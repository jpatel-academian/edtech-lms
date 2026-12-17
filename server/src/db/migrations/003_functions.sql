-- PL/pgSQL business logic. Each function is atomic (runs in one transaction).
--
-- Error codes raised with RAISE EXCEPTION ... USING ERRCODE (mapped to API errors in utils/normalizeError.js):
--   EC400 bad request | EC403 forbidden | EC404 not found | EC409 conflict

-- ------------------------------------------------------------- progress
-- Progress of one student in one course, computed from lesson_progress.
CREATE FUNCTION course_progress(p_student uuid, p_course uuid)
RETURNS TABLE (total_lessons integer, completed_count integer, progress integer, status enrollment_status)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  SELECT count(*)::int INTO total_lessons FROM lessons WHERE course_id = p_course;

  SELECT count(*)::int INTO completed_count
  FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id
  WHERE lp.student_id = p_student AND l.course_id = p_course;

  progress := CASE WHEN total_lessons = 0 THEN 0 ELSE round(100.0 * completed_count / total_lessons)::int END;
  status   := CASE WHEN total_lessons > 0 AND progress = 100 THEN 'completed' ELSE 'active' END;
  RETURN NEXT;
END $$;

-- Keep enrollments.status in step with the computed progress.
CREATE FUNCTION refresh_enrollment_status(p_student uuid, p_course uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  v_status enrollment_status;
BEGIN
  SELECT cp.status INTO v_status FROM course_progress(p_student, p_course) cp;

  UPDATE enrollments e
  SET status       = v_status,
      completed_at = CASE WHEN v_status = 'completed' THEN COALESCE(e.completed_at, now()) END
  WHERE e.student_id = p_student AND e.course_id = p_course AND e.status IS DISTINCT FROM v_status;
END $$;

CREATE FUNCTION refresh_course_enrollments(p_course uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  r record;
BEGIN
  FOR r IN SELECT student_id FROM enrollments WHERE course_id = p_course LOOP
    PERFORM refresh_enrollment_status(r.student_id, p_course);
  END LOOP;
END $$;

-- ----------------------------------------------------------- enrollment
CREATE FUNCTION enroll_student(p_student uuid, p_course uuid) RETURNS enrollments
LANGUAGE plpgsql AS $$
DECLARE
  v_row enrollments;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM courses WHERE id = p_course) THEN
    RAISE EXCEPTION 'Course not found' USING ERRCODE = 'EC404';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = p_student AND role = 'student') THEN
    RAISE EXCEPTION 'Only students can enroll in courses' USING ERRCODE = 'EC403';
  END IF;

  BEGIN
    INSERT INTO enrollments (student_id, course_id) VALUES (p_student, p_course) RETURNING * INTO v_row;
  EXCEPTION WHEN unique_violation THEN          -- the UNIQUE constraint also protects against double clicks / races
    RAISE EXCEPTION 'You are already enrolled in this course' USING ERRCODE = 'EC409';
  END;
  RETURN v_row;
END $$;

-- Mark a lesson complete (idempotent). The trigger on lesson_progress updates the enrollment status.
CREATE FUNCTION complete_lesson(p_student uuid, p_course uuid, p_lesson uuid)
RETURNS TABLE (progress integer, status enrollment_status, completed_lessons uuid[])
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM lessons WHERE id = p_lesson AND course_id = p_course) THEN
    RAISE EXCEPTION 'Lesson not found in this course' USING ERRCODE = 'EC404';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM enrollments WHERE student_id = p_student AND course_id = p_course) THEN
    RAISE EXCEPTION 'Enroll in this course to access its content' USING ERRCODE = 'EC403';
  END IF;

  INSERT INTO lesson_progress (student_id, lesson_id) VALUES (p_student, p_lesson) ON CONFLICT DO NOTHING;

  RETURN QUERY
  SELECT cp.progress, cp.status,
         COALESCE((SELECT array_agg(l.id ORDER BY l.position, l.created_at)
                   FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id
                   WHERE lp.student_id = p_student AND l.course_id = p_course), '{}'::uuid[])
  FROM course_progress(p_student, p_course) cp;
END $$;

-- ---------------------------------------------------------------- quiz
-- Create or replace the single quiz of a course. `p_questions` = [{text, options[], correctIndex}].
CREATE FUNCTION upsert_quiz(p_course uuid, p_title text, p_passing integer, p_questions jsonb) RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
  v_id   uuid;
  v_q    jsonb;
  v_i    integer := 0;
  v_opts text[];
BEGIN
  IF NOT EXISTS (SELECT 1 FROM courses WHERE id = p_course) THEN
    RAISE EXCEPTION 'Course not found' USING ERRCODE = 'EC404';
  END IF;
  IF jsonb_typeof(p_questions) IS DISTINCT FROM 'array' OR jsonb_array_length(p_questions) = 0 THEN
    RAISE EXCEPTION 'Add at least one question' USING ERRCODE = 'EC400';
  END IF;

  INSERT INTO quizzes (course_id, title, passing_score)
  VALUES (p_course, btrim(p_title), COALESCE(p_passing, 50))
  ON CONFLICT (course_id) DO UPDATE SET title = EXCLUDED.title, passing_score = EXCLUDED.passing_score
  RETURNING id INTO v_id;

  DELETE FROM quiz_questions WHERE quiz_id = v_id;

  FOR v_q IN SELECT value FROM jsonb_array_elements(p_questions) LOOP
    v_i := v_i + 1;
    SELECT array_agg(t.val ORDER BY t.ord) INTO v_opts
    FROM jsonb_array_elements_text(v_q -> 'options') WITH ORDINALITY AS t(val, ord);

    IF (v_q ->> 'correctIndex')::int >= COALESCE(cardinality(v_opts), 0) THEN
      RAISE EXCEPTION 'Correct answer is out of range for question "%"', v_q ->> 'text' USING ERRCODE = 'EC400';
    END IF;

    INSERT INTO quiz_questions (quiz_id, position, text, options, correct_index)
    VALUES (v_id, v_i, btrim(v_q ->> 'text'), v_opts, (v_q ->> 'correctIndex')::int);
  END LOOP;
  RETURN v_id;
END $$;

-- Grade and store a student's attempt. Answers are option indexes (0-based), one per question.
CREATE FUNCTION submit_quiz(p_student uuid, p_course uuid, p_answers integer[])
RETURNS TABLE (attempt_id uuid, final_score integer, total_questions integer, percent integer,
               is_passed boolean, pass_mark integer, results jsonb)
LANGUAGE plpgsql AS $$
DECLARE
  v_quiz     quizzes;
  v_q        record;
  v_i        integer := 0;
  v_selected integer;
BEGIN
  SELECT * INTO v_quiz FROM quizzes WHERE quizzes.course_id = p_course;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No quiz available for this course' USING ERRCODE = 'EC404';
  END IF;

  SELECT count(*)::int INTO total_questions FROM quiz_questions WHERE quiz_id = v_quiz.id;
  IF COALESCE(cardinality(p_answers), 0) <> total_questions THEN
    RAISE EXCEPTION 'Please answer all % questions', total_questions USING ERRCODE = 'EC400';
  END IF;

  final_score := 0;
  results := '[]'::jsonb;
  FOR v_q IN SELECT options, correct_index FROM quiz_questions WHERE quiz_id = v_quiz.id ORDER BY position, id LOOP
    v_i := v_i + 1;
    v_selected := p_answers[v_i];
    IF v_selected IS NULL OR v_selected < 0 OR v_selected >= cardinality(v_q.options) THEN
      RAISE EXCEPTION 'One or more answers are invalid' USING ERRCODE = 'EC400';
    END IF;
    IF v_selected = v_q.correct_index THEN final_score := final_score + 1; END IF;
    results := results || jsonb_build_array(jsonb_build_object(
      'selected', v_selected, 'correctIndex', v_q.correct_index, 'correct', v_selected = v_q.correct_index));
  END LOOP;

  percent   := CASE WHEN total_questions = 0 THEN 0 ELSE round(100.0 * final_score / total_questions)::int END;
  is_passed := percent >= v_quiz.passing_score;
  pass_mark := v_quiz.passing_score;

  INSERT INTO quiz_attempts (student_id, quiz_id, course_id, answers, score, total, percentage, passed)
  VALUES (p_student, v_quiz.id, p_course, p_answers, final_score, total_questions, percent, is_passed)
  RETURNING id INTO attempt_id;
  RETURN NEXT;
END $$;

-- ---------------------------------------------------- discussions (social)
CREATE FUNCTION create_post(p_author uuid, p_title text, p_body text, p_course uuid DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
  v_role user_role;
  v_id   uuid;
BEGIN
  SELECT role INTO v_role FROM users WHERE id = p_author;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found' USING ERRCODE = 'EC404';
  END IF;

  IF p_course IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM courses WHERE id = p_course) THEN
      RAISE EXCEPTION 'Course not found' USING ERRCODE = 'EC404';
    END IF;
    IF v_role <> 'admin'
       AND NOT EXISTS (SELECT 1 FROM enrollments WHERE student_id = p_author AND course_id = p_course) THEN
      RAISE EXCEPTION 'Enroll in this course to post in its discussion' USING ERRCODE = 'EC403';
    END IF;
  END IF;

  INSERT INTO posts (author_id, course_id, title, body)
  VALUES (p_author, p_course, btrim(p_title), btrim(p_body))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE FUNCTION add_comment(p_author uuid, p_post uuid, p_body text) RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
  v_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM posts WHERE id = p_post) THEN
    RAISE EXCEPTION 'Post not found' USING ERRCODE = 'EC404';
  END IF;
  INSERT INTO comments (post_id, author_id, body) VALUES (p_post, p_author, btrim(p_body)) RETURNING id INTO v_id;
  RETURN v_id;
END $$;

-- Only the author or an admin may delete a post.
CREATE FUNCTION delete_post(p_actor uuid, p_post uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  v_author uuid;
BEGIN
  SELECT author_id INTO v_author FROM posts WHERE id = p_post;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Post not found' USING ERRCODE = 'EC404';
  END IF;
  IF v_author <> p_actor AND NOT EXISTS (SELECT 1 FROM users WHERE id = p_actor AND role = 'admin') THEN
    RAISE EXCEPTION 'You can only delete your own posts' USING ERRCODE = 'EC403';
  END IF;
  DELETE FROM posts WHERE id = p_post;
END $$;

CREATE FUNCTION delete_comment(p_actor uuid, p_comment uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  v_author uuid;
BEGIN
  SELECT author_id INTO v_author FROM comments WHERE id = p_comment;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Comment not found' USING ERRCODE = 'EC404';
  END IF;
  IF v_author <> p_actor AND NOT EXISTS (SELECT 1 FROM users WHERE id = p_actor AND role = 'admin') THEN
    RAISE EXCEPTION 'You can only delete your own comments' USING ERRCODE = 'EC403';
  END IF;
  DELETE FROM comments WHERE id = p_comment;
END $$;

-- Like if not liked yet, otherwise unlike. The trigger keeps posts.likes_count correct.
CREATE FUNCTION toggle_like(p_user uuid, p_post uuid)
RETURNS TABLE (liked boolean, total integer)
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM posts WHERE id = p_post) THEN
    RAISE EXCEPTION 'Post not found' USING ERRCODE = 'EC404';
  END IF;

  DELETE FROM post_likes WHERE post_id = p_post AND user_id = p_user;
  IF FOUND THEN
    liked := false;
  ELSE
    INSERT INTO post_likes (post_id, user_id) VALUES (p_post, p_user) ON CONFLICT DO NOTHING;
    liked := true;
  END IF;

  SELECT likes_count INTO total FROM posts WHERE id = p_post;
  RETURN NEXT;
END $$;

CREATE FUNCTION toggle_follow(p_follower uuid, p_followee uuid)
RETURNS TABLE (following boolean, followers_total integer)
LANGUAGE plpgsql AS $$
BEGIN
  IF p_follower = p_followee THEN
    RAISE EXCEPTION 'You cannot follow yourself' USING ERRCODE = 'EC400';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = p_followee) THEN
    RAISE EXCEPTION 'User not found' USING ERRCODE = 'EC404';
  END IF;

  DELETE FROM follows WHERE follower_id = p_follower AND followee_id = p_followee;
  IF FOUND THEN
    following := false;
  ELSE
    INSERT INTO follows (follower_id, followee_id) VALUES (p_follower, p_followee) ON CONFLICT DO NOTHING;
    following := true;
  END IF;

  SELECT count(*)::int INTO followers_total FROM follows WHERE followee_id = p_followee;
  RETURN NEXT;
END $$;

-- Posts plus "liked by the viewer"; the single definition every post query reads from.
CREATE FUNCTION post_rows(p_viewer uuid)
RETURNS TABLE (id uuid, author_id uuid, course_id uuid, title text, body text,
               likes_count integer, comments_count integer, created_at timestamptz, liked_by_me boolean)
LANGUAGE sql STABLE AS $$
  SELECT p.id, p.author_id, p.course_id, p.title, p.body, p.likes_count, p.comments_count, p.created_at,
         EXISTS (SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = p_viewer)
  FROM posts p
$$;

-- Feed: my posts and posts from people I follow, newest first, with the total for pagination.
CREATE FUNCTION get_feed(p_viewer uuid, p_limit integer, p_offset bigint)
RETURNS TABLE (id uuid, author_id uuid, course_id uuid, title text, body text,
               likes_count integer, comments_count integer, created_at timestamptz, liked_by_me boolean, total bigint)
LANGUAGE sql STABLE AS $$
  SELECT r.*, count(*) OVER () AS total
  FROM post_rows(p_viewer) r
  WHERE r.author_id = p_viewer
     OR r.author_id IN (SELECT f.followee_id FROM follows f WHERE f.follower_id = p_viewer)
  ORDER BY r.created_at DESC, r.id
  LIMIT p_limit OFFSET p_offset
$$;
