-- Hashtags, mentions, threaded comments and usernames: tables and columns only.
-- (Triggers/functions: 007. Existing rows: 008. Tightened constraints: 009.)

-- A public handle used for @mentions. Nullable for now so existing rows can be backfilled in 008.
ALTER TABLE users ADD COLUMN username text;

-- Replies: a comment may point to another comment of the same post.
ALTER TABLE comments ADD COLUMN parent_id uuid REFERENCES comments (id) ON DELETE CASCADE;
CREATE INDEX comments_parent_idx ON comments (parent_id);

-- ------------------------------------------------------------- hashtags
CREATE TABLE hashtags (
  id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tag text NOT NULL UNIQUE CHECK (tag ~ '^[a-z][a-z0-9_]{1,29}$')      -- stored lower-case, without '#'
);

CREATE TABLE post_hashtags (
  post_id    uuid NOT NULL REFERENCES posts (id)    ON DELETE CASCADE,
  hashtag_id uuid NOT NULL REFERENCES hashtags (id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, hashtag_id)
);
CREATE INDEX post_hashtags_tag_idx ON post_hashtags (hashtag_id, post_id);

-- ------------------------------------------------------------- mentions
CREATE TABLE post_mentions (
  post_id uuid NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,       -- the mentioned user
  PRIMARY KEY (post_id, user_id)
);
CREATE INDEX post_mentions_user_idx ON post_mentions (user_id, post_id);

CREATE TABLE comment_mentions (
  comment_id uuid NOT NULL REFERENCES comments (id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users (id)    ON DELETE CASCADE,
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX comment_mentions_user_idx ON comment_mentions (user_id, comment_id);
