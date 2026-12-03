import * as quizService from '../services/quizService.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { ROLES } from '../constants/index.js';

/** GET /courses/:courseId/quiz (enrolled or admin). Answers only for admins. */
export const get = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Quiz fetched',
    await quizService.getQuiz(req.params.courseId, req.user.role === ROLES.ADMIN)));

/** PUT /courses/:courseId/quiz (admin) - create or replace. */
export const upsert = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Quiz saved', await quizService.upsertQuiz(req.params.courseId, req.body)));

/** DELETE /courses/:courseId/quiz (admin) */
export const remove = asyncHandler(async (req, res) => {
  await quizService.deleteQuiz(req.params.courseId);
  sendSuccess(res, 200, 'Quiz deleted');
});

/** POST /courses/:courseId/quiz/submit (student) */
export const submit = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Quiz submitted',
    await quizService.submitQuiz(req.user._id, req.params.courseId, req.body.answers)));

/** GET /courses/:courseId/quiz/attempts (student) */
export const attempts = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Attempts fetched', await quizService.myAttempts(req.user._id, req.params.courseId)));
