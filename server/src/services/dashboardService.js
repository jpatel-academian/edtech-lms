import Course from '../models/Course.js';
import User from '../models/User.js';
import { ROLES } from '../constants/index.js';
import Enrollment from '../models/Enrollment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { myEnrollments } from './enrollmentService.js';
import { ENROLLMENT_STATUS } from '../constants/index.js';

/** Shape a quiz attempt for the dashboard. */
const toScore = (a) => ({
  course: a.course,
  score: a.score,
  total: a.total,
  percentage: a.percentage,
  passed: a.passed,
  attemptedAt: a.attemptedAt,
});

/**
 * Student dashboard: enrolled / completed courses, quiz scores, average progress.
 */
export const studentDashboard = async (studentId) => {
  const [enrollments, attempts] = await Promise.all([
    myEnrollments(studentId),
    QuizAttempt.find({ student: studentId }).populate('course', 'title').sort('-attemptedAt').lean(),
  ]);

  const completed = enrollments.filter((e) => e.status === ENROLLMENT_STATUS.COMPLETED);
  const avgProgress = enrollments.length
    ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
    : 0;

  // Best attempt per course.
  const best = new Map();
  attempts.forEach((a) => {
    const key = String(a.course?._id);
    if (!best.has(key) || a.percentage > best.get(key).percentage) best.set(key, a);
  });

  return {
    stats: {
      enrolled: enrollments.length,
      completed: completed.length,
      inProgress: enrollments.length - completed.length,
      averageProgress: avgProgress,
      quizzesAttempted: attempts.length,
    },
    enrolledCourses: enrollments,
    completedCourses: completed,
    quizScores: [...best.values()].map(toScore),
    recentAttempts: attempts.slice(0, 5).map(toScore),
  };
};

/** Admin overview counters. */
export const adminDashboard = async () => {
  const [courses, students, enrollments, attempts] = await Promise.all([
    Course.countDocuments(),
    User.countDocuments({ role: ROLES.STUDENT }),
    Enrollment.countDocuments(),
    QuizAttempt.countDocuments(),
  ]);
  return { courses, students, enrollments, attempts };
};
