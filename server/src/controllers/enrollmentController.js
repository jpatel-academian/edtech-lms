import * as enrollmentService from '../services/enrollmentService.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/** POST /courses/:courseId/enroll (student) */
export const enroll = asyncHandler(async (req, res) =>
  sendSuccess(res, 201, 'Enrolled successfully', await enrollmentService.enroll(req.user._id, req.params.courseId)));

/** GET /courses/:courseId/enrollment (student) */
export const status = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Enrollment status',
    await enrollmentService.getEnrollmentStatus(req.user._id, req.params.courseId)));

/** GET /enrollments/my (student) */
export const mine = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Enrollments fetched', await enrollmentService.myEnrollments(req.user._id)));

/** POST /courses/:courseId/lessons/:lessonId/complete (student) */
export const complete = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Lesson marked as completed',
    await enrollmentService.completeLesson(req.user._id, req.params.courseId, req.params.lessonId)));
