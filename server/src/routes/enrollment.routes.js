import { Router } from 'express';
import * as enrollments from '../controllers/enrollmentController.js';
import { studentOnly } from './guards.js';

const router = Router();

router.get('/my', ...studentOnly, enrollments.mine);

export default router;
