import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import ApiError from '../utils/ApiError.js';
import { computeProgress } from '../utils/progress.js';

/**
 * Enroll a student. Duplicate enrollment is rejected (409) both by an explicit
 * check and by the unique `{student, course}` index (race-condition safe).
 */
export const enroll = async (studentId, courseId) => {
  const course = await Course.findById(courseId);
  if (!course) throw ApiError.notFound('Course not found');

  if (await Enrollment.exists({ student: studentId, course: courseId })) {
    throw ApiError.conflict('You are already enrolled in this course');
  }
  return Enrollment.create({ student: studentId, course: courseId });
};

/** Whether the student is enrolled in a course. */
export const getEnrollmentStatus = async (studentId, courseId) => {
  const enrollment = await Enrollment.findOne({ student: studentId, course: courseId });
  return { enrolled: Boolean(enrollment) };
};

/**
 * Map course id -> array of lesson ids for the given courses (single aggregation).
 * @param {Array<any>} courseIds
 * @returns {Promise<Map<string,string[]>>}
 */
const getLessonIdsByCourse = async (courseIds) => {
  const rows = await Lesson.aggregate([
    { $match: { course: { $in: courseIds } } },
    { $group: { _id: '$course', ids: { $push: '$_id' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.ids]));
};

/**
 * All enrollments of a student with computed progress.
 * @returns {Promise<Array<object>>}
 */
export const myEnrollments = async (studentId) => {
  const enrollments = await Enrollment.find({ student: studentId }).populate('course').sort('-enrolledAt').lean();
  const valid = enrollments.filter((e) => e.course);
  const lessonsByCourse = await getLessonIdsByCourse(valid.map((e) => e.course._id));

  return valid.map((e) => {
    const { completedCount, totalLessons, progress, status } = computeProgress(
      e.completedLessons,
      lessonsByCourse.get(String(e.course._id)) || []
    );
    return {
      _id: e._id,
      course: e.course,
      enrolledAt: e.enrolledAt,
      completedLessons: e.completedLessons,
      totalLessons,
      completedCount,
      progress,
      status,
    };
  });
};

/**
 * Mark a lesson complete (idempotent) and update the enrollment status.
 * @returns {Promise<{progress:number,status:string,completedLessons:string[]}>}
 */
export const completeLesson = async (studentId, courseId, lessonId) => {
  const lesson = await Lesson.findOne({ _id: lessonId, course: courseId });
  if (!lesson) throw ApiError.notFound('Lesson not found in this course');

  const enrollment = await Enrollment.findOneAndUpdate(
    { student: studentId, course: courseId },
    { $addToSet: { completedLessons: lessonId } },
    { returnDocument: 'after' }
  );
  if (!enrollment) throw ApiError.forbidden('Enroll in this course to access its content');

  const lessonIds = (await Lesson.find({ course: courseId }).select('_id').lean()).map((l) => l._id);
  const { completedIds, progress, status } = computeProgress(enrollment.completedLessons, lessonIds);

  if (enrollment.status !== status) {
    enrollment.status = status;
    await enrollment.save();
  }
  return { progress, status, completedLessons: completedIds };
};
