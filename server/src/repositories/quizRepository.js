import { many, one } from '../config/db.js';

export const findByCourse = (courseId) =>
  one('SELECT id, course_id, title, passing_score FROM quizzes WHERE course_id = $1', [courseId]);

/** Questions of a quiz; `correct_index` is selected only when `includeAnswers` is true. */
export const listQuestions = (quizId, includeAnswers = false) =>
  many(
    `SELECT id, text, options${includeAnswers ? ', correct_index' : ''} FROM quiz_questions WHERE quiz_id = $1 ORDER BY position, id`,
    [quizId]
  );

/** Create or replace the quiz of a course through `upsert_quiz()` (atomic in SQL). */
export const upsert = (courseId, { title, passingScore, questions }) =>
  one('SELECT upsert_quiz($1, $2, $3, $4::jsonb)', [courseId, title, passingScore ?? null, JSON.stringify(questions)]);

/** Delete the quiz of a course. Returns `{ id }` or null. */
export const remove = (courseId) => one('DELETE FROM quizzes WHERE course_id = $1 RETURNING id', [courseId]);

/** Grade and store an attempt through `submit_quiz()`; returns the raw result row. */
export const submit = (studentId, courseId, answers) => one('SELECT * FROM submit_quiz($1, $2, $3::int[])', [studentId, courseId, answers]);

export const attemptsByStudentCourse = (studentId, courseId) =>
  many(
    `SELECT id, score, total, percentage, passed, attempted_at FROM quiz_attempts
     WHERE student_id = $1 AND course_id = $2 ORDER BY attempted_at DESC`,
    [studentId, courseId]
  );
