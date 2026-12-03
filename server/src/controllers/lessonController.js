import * as lessonService from '../services/lessonService.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/** GET /courses/:courseId/lessons (enrolled or admin) */
export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Lessons fetched', await lessonService.listLessons(req.params.courseId)));

/** POST /courses/:courseId/lessons (admin) */
export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, 201, 'Lesson created', await lessonService.createLesson(req.params.courseId, req.body)));

/** PUT /courses/:courseId/lessons/:lessonId (admin) */
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Lesson updated',
    await lessonService.updateLesson(req.params.courseId, req.params.lessonId, req.body)));

/** DELETE /courses/:courseId/lessons/:lessonId (admin) */
export const remove = asyncHandler(async (req, res) => {
  await lessonService.deleteLesson(req.params.courseId, req.params.lessonId);
  sendSuccess(res, 200, 'Lesson deleted');
});
