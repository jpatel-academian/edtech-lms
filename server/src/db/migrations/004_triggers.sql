-- Triggers: automatic housekeeping so rules hold no matter how data is written.

CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER users_updated   BEFORE UPDATE ON users   FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER courses_updated BEFORE UPDATE ON courses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER posts_updated   BEFORE UPDATE ON posts   FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Emails are stored trimmed and lower-case, so the UNIQUE constraint is effectively case-insensitive.
CREATE FUNCTION normalize_email() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.email := lower(btrim(NEW.email));
  RETURN NEW;
END $$;

CREATE TRIGGER users_normalize_email BEFORE INSERT OR UPDATE OF email ON users
  FOR EACH ROW EXECUTE FUNCTION normalize_email();

-- Denormalised counters on posts.
CREATE FUNCTION bump_post_likes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSE
    UPDATE posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER post_likes_count AFTER INSERT OR DELETE ON post_likes
  FOR EACH ROW EXECUTE FUNCTION bump_post_likes();

CREATE FUNCTION bump_post_comments() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSE
    UPDATE posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER post_comments_count AFTER INSERT OR DELETE ON comments
  FOR EACH ROW EXECUTE FUNCTION bump_post_comments();

-- Enrollment status follows progress: when a lesson is completed...
CREATE FUNCTION progress_changed() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_course uuid;
BEGIN
  SELECT course_id INTO v_course FROM lessons WHERE id = COALESCE(NEW.lesson_id, OLD.lesson_id);
  IF FOUND THEN
    PERFORM refresh_enrollment_status(COALESCE(NEW.student_id, OLD.student_id), v_course);
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER lesson_progress_status AFTER INSERT OR DELETE ON lesson_progress
  FOR EACH ROW EXECUTE FUNCTION progress_changed();

-- ...and when lessons are added to or removed from a course.
CREATE FUNCTION lessons_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Course delete cascades to its lessons; nothing to refresh then.
  IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM courses WHERE id = OLD.course_id) THEN
    RETURN NULL;
  END IF;
  PERFORM refresh_course_enrollments(COALESCE(NEW.course_id, OLD.course_id));
  RETURN NULL;
END $$;

CREATE TRIGGER lessons_status AFTER INSERT OR DELETE ON lessons
  FOR EACH ROW EXECUTE FUNCTION lessons_changed();
