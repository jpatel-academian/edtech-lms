-- Functions and triggers for usernames, hashtags, mentions, threads and suggestions.

-- ------------------------------------------------------------ usernames
-- "Priya Sharma" -> priya_sharma, then priya_sharma_2 ... until it is free.
CREATE FUNCTION generate_username(p_name text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
  v_base text := left(btrim(regexp_replace(lower(p_name), '[^a-z0-9]+', '_', 'g'), '_'), 14);
  v_try  text;
  v_n    integer := 1;
BEGIN
  IF char_length(v_base) < 3 THEN
    v_base := 'user';
  END IF;
  v_try := v_base;
  WHILE EXISTS (SELECT 1 FROM users WHERE username = v_try) LOOP
    v_n := v_n + 1;
    v_try := v_base || '_' || v_n;
  END LOOP;
  RETURN v_try;
END $$;

-- New users get a username automatically; handles are always stored lower-case.
CREATE FUNCTION set_username() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.username := CASE WHEN NEW.username IS NULL OR btrim(NEW.username) = ''
                       THEN generate_username(NEW.name) ELSE lower(btrim(NEW.username)) END;
  RETURN NEW;
END $$;

CREATE TRIGGER users_set_username BEFORE INSERT OR UPDATE OF username ON users
  FOR EACH ROW EXECUTE FUNCTION set_username();

-- ------------------------------------------------------ parsing helpers
-- '#Tag' must start a word, so "C#" and "a#b" are not tags. Result is lower-case, without '#'.
CREATE FUNCTION extract_tags(p_text text) RETURNS text[]
LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE(array_agg(DISTINCT lower(m[1])), '{}')
  FROM regexp_matches(p_text, '(?:^|[^[:alnum:]_])#([[:alpha:]][[:alnum:]_]{1,29})', 'g') AS m
$$;

-- '@name' must start a word, so e-mail addresses are ignored.
CREATE FUNCTION extract_mentions(p_text text) RETURNS text[]
LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE(array_agg(DISTINCT lower(m[1])), '{}')
  FROM regexp_matches(p_text, '(?:^|[^[:alnum:]_])@([[:alnum:]_]{3,20})', 'g') AS m
$$;

-- ---------------------------------------------- keep tags/mentions in sync
CREATE FUNCTION sync_post_links() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_text text := NEW.title || ' ' || NEW.body;
  v_tags text[] := extract_tags(v_text);
BEGIN
  INSERT INTO hashtags (tag) SELECT unnest(v_tags) ON CONFLICT (tag) DO NOTHING;

  DELETE FROM post_hashtags ph USING hashtags h
   WHERE ph.post_id = NEW.id AND h.id = ph.hashtag_id AND NOT (h.tag = ANY (v_tags));
  INSERT INTO post_hashtags (post_id, hashtag_id)
    SELECT NEW.id, h.id FROM hashtags h WHERE h.tag = ANY (v_tags)
  ON CONFLICT DO NOTHING;

  DELETE FROM post_mentions pm USING users u
   WHERE pm.post_id = NEW.id AND u.id = pm.user_id AND NOT (u.username = ANY (extract_mentions(v_text)));
  INSERT INTO post_mentions (post_id, user_id)
    SELECT NEW.id, u.id FROM users u
     WHERE u.username = ANY (extract_mentions(v_text)) AND u.id <> NEW.author_id
  ON CONFLICT DO NOTHING;
  RETURN NULL;
END $$;

CREATE TRIGGER posts_sync_links AFTER INSERT OR UPDATE OF title, body ON posts
  FOR EACH ROW EXECUTE FUNCTION sync_post_links();

CREATE FUNCTION sync_comment_mentions() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO comment_mentions (comment_id, user_id)
    SELECT NEW.id, u.id FROM users u
     WHERE u.username = ANY (extract_mentions(NEW.body)) AND u.id <> NEW.author_id
  ON CONFLICT DO NOTHING;
  RETURN NULL;
END $$;

CREATE TRIGGER comments_sync_mentions AFTER INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION sync_comment_mentions();

-- ------------------------------------------------------- trending tags
-- Simple CTEs: recent posts -> tag counts -> tag names.
CREATE FUNCTION trending_hashtags(p_limit integer DEFAULT 10, p_days integer DEFAULT 7)
RETURNS TABLE (tag text, posts_count bigint)
LANGUAGE sql STABLE AS $$
  WITH recent AS (
    SELECT id FROM posts WHERE created_at >= now() - make_interval(days => p_days)
  ), counts AS (
    SELECT ph.hashtag_id, count(*) AS n
    FROM post_hashtags ph JOIN recent r ON r.id = ph.post_id
    GROUP BY ph.hashtag_id
  )
  SELECT h.tag, c.n FROM counts c JOIN hashtags h ON h.id = c.hashtag_id
  ORDER BY c.n DESC, h.tag LIMIT p_limit
$$;

-- ------------------------------------------------------- mentions feed
-- Posts where I am @mentioned, in the post itself or in one of its comments.
CREATE FUNCTION get_mentions(p_viewer uuid, p_limit integer, p_offset bigint)
RETURNS TABLE (id uuid, author_id uuid, course_id uuid, title text, body text,
               likes_count integer, comments_count integer, created_at timestamptz, liked_by_me boolean, total bigint)
LANGUAGE sql STABLE AS $$
  WITH mentioned AS (
    SELECT post_id FROM post_mentions WHERE user_id = p_viewer
    UNION
    SELECT c.post_id FROM comment_mentions cm JOIN comments c ON c.id = cm.comment_id WHERE cm.user_id = p_viewer
  )
  SELECT r.*, count(*) OVER () AS total
  FROM post_rows(p_viewer) r JOIN mentioned m ON m.post_id = r.id
  ORDER BY r.created_at DESC, r.id
  LIMIT p_limit OFFSET p_offset
$$;

-- -------------------------------------------------- threaded comments
-- Replies: the new comment must belong to the same post; nesting is limited to 4 levels.
DROP FUNCTION add_comment(uuid, uuid, text);
CREATE FUNCTION add_comment(p_author uuid, p_post uuid, p_body text, p_parent uuid DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
  v_id          uuid;
  v_parent_post uuid;
  v_depth       integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM posts WHERE id = p_post) THEN
    RAISE EXCEPTION 'Post not found' USING ERRCODE = 'EC404';
  END IF;

  IF p_parent IS NOT NULL THEN
    SELECT post_id INTO v_parent_post FROM comments WHERE id = p_parent;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Comment to reply to was not found' USING ERRCODE = 'EC404';
    END IF;
    IF v_parent_post <> p_post THEN
      RAISE EXCEPTION 'That comment belongs to a different post' USING ERRCODE = 'EC400';
    END IF;

    -- Recursive CTE: walk from the parent up to the root to count its depth.
    WITH RECURSIVE ancestors AS (
      SELECT id, parent_id, 1 AS depth FROM comments WHERE id = p_parent
      UNION ALL
      SELECT c.id, c.parent_id, a.depth + 1 FROM comments c JOIN ancestors a ON c.id = a.parent_id
    )
    SELECT max(depth) INTO v_depth FROM ancestors;
    IF v_depth >= 4 THEN
      RAISE EXCEPTION 'Replies can be nested at most 4 levels deep' USING ERRCODE = 'EC400';
    END IF;
  END IF;

  INSERT INTO comments (post_id, author_id, parent_id, body)
  VALUES (p_post, p_author, p_parent, btrim(p_body)) RETURNING id INTO v_id;
  RETURN v_id;
END $$;

-- A post's comments as a tree, flattened in display order (each reply right after its parent).
CREATE FUNCTION comment_thread(p_post uuid)
RETURNS TABLE (id uuid, post_id uuid, author_id uuid, parent_id uuid, body text, created_at timestamptz, depth integer)
LANGUAGE sql STABLE AS $$
  WITH RECURSIVE thread AS (
    SELECT c.id, c.post_id, c.author_id, c.parent_id, c.body, c.created_at, 0 AS depth,
           ARRAY[to_char(c.created_at AT TIME ZONE 'UTC', 'YYYYMMDDHH24MISSUS') || c.id::text] AS sort_key
    FROM comments c WHERE c.post_id = p_post AND c.parent_id IS NULL
    UNION ALL
    SELECT c.id, c.post_id, c.author_id, c.parent_id, c.body, c.created_at, t.depth + 1,
           t.sort_key || (to_char(c.created_at AT TIME ZONE 'UTC', 'YYYYMMDDHH24MISSUS') || c.id::text)
    FROM comments c JOIN thread t ON c.parent_id = t.id
  )
  SELECT t.id, t.post_id, t.author_id, t.parent_id, t.body, t.created_at, t.depth FROM thread t ORDER BY t.sort_key
$$;

-- ------------------------------------------------- people you may know
-- CTEs: who I follow -> who they follow (counted as mutual connections) -> fill up with newest users.
CREATE FUNCTION suggest_users(p_viewer uuid, p_limit integer DEFAULT 6)
RETURNS TABLE (user_id uuid, mutual bigint)
LANGUAGE sql STABLE AS $$
  WITH mine AS (
    SELECT followee_id FROM follows WHERE follower_id = p_viewer
  ), friends_of_friends AS (
    SELECT f.followee_id AS candidate, count(*) AS mutual
    FROM follows f JOIN mine m ON m.followee_id = f.follower_id
    WHERE f.followee_id <> p_viewer AND f.followee_id NOT IN (SELECT followee_id FROM mine)
    GROUP BY f.followee_id
  ), newest AS (
    SELECT u.id AS candidate, 0::bigint AS mutual FROM users u
    WHERE u.id <> p_viewer AND u.id NOT IN (SELECT followee_id FROM mine)
      AND u.id NOT IN (SELECT candidate FROM friends_of_friends)
    ORDER BY u.created_at DESC
  )
  SELECT candidate, mutual FROM (
    SELECT * FROM friends_of_friends UNION ALL SELECT * FROM newest
  ) s ORDER BY mutual DESC, candidate LIMIT p_limit
$$;
