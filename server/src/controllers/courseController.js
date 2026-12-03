import * as courseService from '../services/courseService.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/** GET /courses */
export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Courses fetched', await courseService.listCourses(req.query)));

/** GET /courses/:courseId */
export const getOne = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Course fetched', await courseService.getCourse(req.params.courseId)));

/** POST /courses (admin) */
export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, 201, 'Course created', await courseService.createCourse(req.body, req.user._id)));

/** PUT /courses/:courseId (admin) */
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Course updated', await courseService.updateCourse(req.params.courseId, req.body)));

/** DELETE /courses/:courseId (admin) */
export const remove = asyncHandler(async (req, res) => {
  await courseService.deleteCourse(req.params.courseId);
  sendSuccess(res, 200, 'Course deleted');
});
