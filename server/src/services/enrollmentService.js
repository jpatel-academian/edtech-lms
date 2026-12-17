import { toCourseRef } from '../repositories/courseRepository.js';
import * as enrollmentRepository from '../repositories/enrollmentRepository.js';

/**
 * Enroll a student. Duplicates, unknown courses and non-students are rejected inside `enroll_student()`.
 * @returns {Promise<{id:string,status:string,enrolledAt:Date}>}
 */
export const enroll = async (studentId, courseId) => {
  const row = await enrollmentRepository.enroll(studentId, courseId);
  return { id: row.id, status: row.status, enrolledAt: row.enrolledAt };
};

/** Whether the student is enrolled in a course. */
export const getEnrollmentStatus = (studentId, courseId) => enrollmentRepository.status(studentId, courseId);

/** All enrollments of a student with computed progress. */
export const myEnrollments = async (studentId) => {
  const rows = await enrollmentRepository.listByStudent(studentId);
  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    enrolledAt: row.enrolledAt,
    totalLessons: row.totalLessons,
    completedCount: row.completedCount,
    progress: row.progress,
    completedLessons: row.completedLessons,
    course: toCourseRef(row),
  }));
};

/**
 * Mark a lesson complete (idempotent). Rules are enforced by `complete_lesson()`.
 * @returns {Promise<{progress:number,status:string,completedLessons:string[]}>}
 */
export const completeLesson = (studentId, courseId, lessonId) => enrollmentRepository.completeLesson(studentId, courseId, lessonId);
