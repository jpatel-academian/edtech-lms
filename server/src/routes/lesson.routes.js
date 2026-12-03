import { Router } from 'express';
import authenticate from '../middlewares/authenticate.js';
import requireEnrollment from '../middlewares/requireEnrollment.js';
import validate from '../middlewares/validate.js';
import { courseAndLessonParams, courseIdParam } from '../validators/common.js';
import { lessonRules, lessonUpdateRules } from '../validators/lesson.validator.js';
import * as lessons from '../controllers/lessonController.js';
import * as enrollments from '../controllers/enrollmentController.js';
import { adminOnly, studentOnly } from './guards.js';

// Mounted at /courses/:courseId/lessons
const router = Router({ mergeParams: true });

// read: enrolled student or admin; write: admin
router.get('/', authenticate, courseIdParam, validate, requireEnrollment, lessons.list);
router.post('/', ...adminOnly, courseIdParam, lessonRules, validate, lessons.create);
router.put('/:lessonId', ...adminOnly, courseAndLessonParams, lessonUpdateRules, validate, lessons.update);
router.delete('/:lessonId', ...adminOnly, courseAndLessonParams, validate, lessons.remove);
router.post('/:lessonId/complete', ...studentOnly, courseAndLessonParams, validate, requireEnrollment, enrollments.complete);

export default router;
