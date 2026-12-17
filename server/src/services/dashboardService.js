import { ENROLLMENT_STATUS } from '../constants/index.js';
import { toCourseRef } from '../repositories/courseRepository.js';
import * as dashboardRepository from '../repositories/dashboardRepository.js';
import { myEnrollments } from './enrollmentService.js';

const toScore = (a) => ({
  course: toCourseRef(a),
  score: a.score,
  total: a.total,
  percentage: a.percentage,
  passed: a.passed,
  attemptedAt: a.attemptedAt,
});

/** Student dashboard: enrolled / completed courses, quiz scores, average progress. */
export const studentDashboard = async (studentId) => {
  const [enrollments, attempts] = await Promise.all([
    myEnrollments(studentId),
    dashboardRepository.attemptsWithCourse(studentId),
  ]);

  const completed = enrollments.filter((e) => e.status === ENROLLMENT_STATUS.COMPLETED);
  const averageProgress = enrollments.length
    ? Math.round(enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length)
    : 0;

  // Best attempt per course (ties keep the most recent, as attempts are newest first).
  const best = new Map();
  attempts.forEach((a) => {
    if (!best.has(a.courseId) || a.percentage > best.get(a.courseId).percentage) best.set(a.courseId, a);
  });

  return {
    stats: {
      enrolled: enrollments.length,
      completed: completed.length,
      inProgress: enrollments.length - completed.length,
      averageProgress,
      quizzesAttempted: attempts.length,
    },
    enrolledCourses: enrollments,
    completedCourses: completed,
    quizScores: [...best.values()].map(toScore),
  };
};

/** Admin overview counters. */
export const adminDashboard = () => dashboardRepository.adminCounts();
