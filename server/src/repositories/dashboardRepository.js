import { many, one } from '../config/db.js';
import { COURSE_REF_SQL } from './courseRepository.js';

/** A student's quiz attempts (newest first) with the embedded course columns. */
export const attemptsWithCourse = (studentId) =>
  many(
    `SELECT qa.score, qa.total, qa.percentage, qa.passed, qa.attempted_at, ${COURSE_REF_SQL}
     FROM quiz_attempts qa JOIN courses c ON c.id = qa.course_id
     WHERE qa.student_id = $1 ORDER BY qa.attempted_at DESC`,
    [studentId]
  );

/** Overview counters for admins. */
export const adminCounts = () =>
  one(`SELECT (SELECT count(*) FROM courses) AS courses,
              (SELECT count(*) FROM users WHERE role = 'student') AS students,
              (SELECT count(*) FROM enrollments) AS enrollments,
              (SELECT count(*) FROM quiz_attempts) AS attempts`);
