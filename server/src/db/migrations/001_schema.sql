-- EduConnect schema: types, tables, constraints and indexes.
-- Integrity rules live here as constraints; behaviour lives in 002+ (views, functions, triggers).

CREATE TYPE user_role         AS ENUM ('admin', 'student');
CREATE TYPE course_level      AS ENUM ('Beginner', 'Intermediate', 'Advanced');
CREATE TYPE enrollment_status AS ENUM ('active', 'completed');

-- ---------------------------------------------------------------- users
CREATE TABLE users (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text        NOT NULL CHECK (char_length(btrim(name)) >= 2),
  email         text        NOT NULL UNIQUE,            -- lower-cased by trigger, so uniqueness is case-insensitive
  password_hash text        NOT NULL,
  role          user_role   NOT NULL DEFAULT 'student',
  bio           text        NOT NULL DEFAULT '' CHECK (char_length(bio) <= 300),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- -------------------------------------------------------------- courses
CREATE TABLE courses (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  title         text          NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  description   text          NOT NULL CHECK (btrim(description) <> ''),
  category      text          NOT NULL CHECK (btrim(category) <> ''),
  level         course_level  NOT NULL DEFAULT 'Beginner',
  thumbnail     text          NOT NULL DEFAULT '',
  instructor_id uuid          NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at    timestamptz   NOT NULL DEFAULT now(),
  updated_at    timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX courses_created_idx ON courses (created_at DESC);
CREATE INDEX courses_instructor_idx ON courses (instructor_id);
CREATE INDEX courses_category_idx ON courses (lower(category));

CREATE TABLE lessons (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id  uuid        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  title      text        NOT NULL CHECK (btrim(title) <> ''),
  content    text        NOT NULL CHECK (btrim(content) <> ''),
  video_url  text        NOT NULL DEFAULT '',
  position   integer     NOT NULL DEFAULT 1 CHECK (position >= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lessons_course_position_idx ON lessons (course_id, position);

-- ---------------------------------------- enrollment and learning progress
CREATE TABLE enrollments (
  id           uuid              PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   uuid              NOT NULL REFERENCES users (id)   ON DELETE CASCADE,
  course_id    uuid              NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  status       enrollment_status NOT NULL DEFAULT 'active',
  enrolled_at  timestamptz       NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (student_id, course_id)                          -- one enrollment per student per course
);
CREATE INDEX enrollments_course_idx ON enrollments (course_id);

-- One row per completed lesson. Replaces an array column: deleting a lesson removes its progress automatically.
CREATE TABLE lesson_progress (
  student_id   uuid        NOT NULL REFERENCES users (id)   ON DELETE CASCADE,
  lesson_id    uuid        NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, lesson_id)
);
CREATE INDEX lesson_progress_lesson_idx ON lesson_progress (lesson_id);

-- ---------------------------------------------------------------- quizzes
CREATE TABLE quizzes (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id     uuid        NOT NULL UNIQUE REFERENCES courses (id) ON DELETE CASCADE,   -- one quiz per course
  title         text        NOT NULL CHECK (btrim(title) <> ''),
  passing_score integer     NOT NULL DEFAULT 50 CHECK (passing_score BETWEEN 0 AND 100),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE quiz_questions (
  id            uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id       uuid    NOT NULL REFERENCES quizzes (id) ON DELETE CASCADE,
  position      integer NOT NULL,
  text          text    NOT NULL CHECK (btrim(text) <> ''),
  options       text[]  NOT NULL CHECK (cardinality(options) BETWEEN 2 AND 6),
  correct_index integer NOT NULL CHECK (correct_index >= 0),
  CHECK (correct_index < cardinality(options))             -- the right answer must be one of the options
);
CREATE INDEX quiz_questions_quiz_idx ON quiz_questions (quiz_id, position);

CREATE TABLE quiz_attempts (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   uuid        NOT NULL REFERENCES users (id)   ON DELETE CASCADE,
  quiz_id      uuid        NOT NULL REFERENCES quizzes (id) ON DELETE CASCADE,
  course_id    uuid        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  answers      integer[]   NOT NULL,
  score        integer     NOT NULL,
  total        integer     NOT NULL,
  percentage   integer     NOT NULL,
  passed       boolean     NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX quiz_attempts_course_idx ON quiz_attempts (course_id);
CREATE INDEX quiz_attempts_student_idx ON quiz_attempts (student_id, course_id, attempted_at DESC);

-- ------------------------------------------------------ discussions (social)
CREATE TABLE posts (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id      uuid        NOT NULL REFERENCES users (id)   ON DELETE CASCADE,
  course_id      uuid                 REFERENCES courses (id) ON DELETE SET NULL,   -- optional course tag
  title          text        NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 150),
  body           text        NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  likes_count    integer     NOT NULL DEFAULT 0,          -- maintained by trigger
  comments_count integer     NOT NULL DEFAULT 0,          -- maintained by trigger
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX posts_created_idx ON posts (created_at DESC, id);
CREATE INDEX posts_course_idx  ON posts (course_id, created_at DESC);
CREATE INDEX posts_author_idx  ON posts (author_id, created_at DESC);

CREATE TABLE comments (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    uuid        NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  author_id  uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body       text        NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX comments_post_idx ON comments (post_id, created_at);

CREATE TABLE post_likes (
  post_id    uuid        NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)                          -- a user can like a post only once
);
CREATE INDEX post_likes_user_idx ON post_likes (user_id);

CREATE TABLE follows (
  follower_id uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  followee_id uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followee_id),
  CHECK (follower_id <> followee_id)                      -- nobody follows themselves
);
CREATE INDEX follows_followee_idx ON follows (followee_id);
