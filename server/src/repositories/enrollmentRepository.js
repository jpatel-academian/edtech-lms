import { many, one } from '../config/db.js';
import { COURSE_REF_SQL } from './courseRepository.js';

/** Enroll through `enroll_student()` (duplicate / unknown course / non-student are rejected in SQL). */
export const enroll = (studentId, courseId) => one('SELECT * FROM enroll_student($1, $2)', [studentId, courseId]);

/** `{ enrolled: boolean }` */
export const status = (studentId, courseId) =>
  one('SELECT EXISTS (SELECT 1 FROM enrollments WHERE student_id = $1 AND course_id = $2) AS enrolled', [studentId, courseId]);

/** A student's enrollments with computed progress (`v_enrollment_progress`) and the embedded course columns. */
export const listByStudent = (studentId) =>
  many(
    `SELECT ep.id, ep.status, ep.enrolled_at, ep.total_lessons, ep.completed_count, ep.progress, ep.completed_lessons,
            ${COURSE_REF_SQL}
     FROM v_enrollment_progress ep JOIN courses c ON c.id = ep.course_id
     WHERE ep.student_id = $1
     ORDER BY ep.enrolled_at DESC`,
    [studentId]
  );

/** Mark a lesson complete through `complete_lesson()` (idempotent; rules live in SQL). */
export const completeLesson = (studentId, courseId, lessonId) =>
  one('SELECT * FROM complete_lesson($1, $2, $3)', [studentId, courseId, lessonId]);
