import { Router } from 'express';
import validate from '../middlewares/validate.js';
import { courseIdParam } from '../validators/common.js';
import { courseListRules, courseRules, courseUpdateRules } from '../validators/course.validator.js';
import * as courses from '../controllers/courseController.js';
import * as enrollments from '../controllers/enrollmentController.js';
import lessonRoutes from './lesson.routes.js';
import quizRoutes from './quiz.routes.js';
import { adminOnly, studentOnly } from './guards.js';

const router = Router();

router.get('/', courseListRules, validate, courses.list);
router.get('/:courseId', courseIdParam, validate, courses.getOne);
router.post('/', ...adminOnly, courseRules, validate, courses.create);
router.put('/:courseId', ...adminOnly, courseIdParam, courseUpdateRules, validate, courses.update);
router.delete('/:courseId', ...adminOnly, courseIdParam, validate, courses.remove);

// Enrollment actions for a course
router.post('/:courseId/enroll', ...studentOnly, courseIdParam, validate, enrollments.enroll);
router.get('/:courseId/enrollment', ...studentOnly, courseIdParam, validate, enrollments.status);

// Nested resources
router.use('/:courseId/lessons', lessonRoutes);
router.use('/:courseId/quiz', quizRoutes);

export default router;
