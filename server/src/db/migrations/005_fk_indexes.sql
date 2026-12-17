-- Foreign keys that cascade on delete need an index, or each delete scans the child table.
CREATE INDEX IF NOT EXISTS quiz_attempts_quiz_idx ON quiz_attempts (quiz_id);
CREATE INDEX IF NOT EXISTS comments_author_idx ON comments (author_id);
