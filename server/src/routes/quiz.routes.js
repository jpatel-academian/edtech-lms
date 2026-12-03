import { Router } from 'express';
import authenticate from '../middlewares/authenticate.js';
import requireEnrollment from '../middlewares/requireEnrollment.js';
import validate from '../middlewares/validate.js';
import { courseIdParam } from '../validators/common.js';
import { quizRules, quizSubmitRules } from '../validators/quiz.validator.js';
import * as quiz from '../controllers/quizController.js';
import { adminOnly, studentOnly } from './guards.js';

// Mounted at /courses/:courseId/quiz
const router = Router({ mergeParams: true });

router.get('/', authenticate, courseIdParam, validate, requireEnrollment, quiz.get);
router.put('/', ...adminOnly, courseIdParam, quizRules, validate, quiz.upsert);
router.delete('/', ...adminOnly, courseIdParam, validate, quiz.remove);
router.post('/submit', ...studentOnly, courseIdParam, quizSubmitRules, validate, requireEnrollment, quiz.submit);
router.get('/attempts', ...studentOnly, courseIdParam, validate, requireEnrollment, quiz.attempts);

export default router;
