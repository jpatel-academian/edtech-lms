import { Router } from 'express';
import * as dashboard from '../controllers/dashboardController.js';
import { adminOnly, studentOnly } from './guards.js';

const router = Router();

router.get('/student', ...studentOnly, dashboard.student);
router.get('/admin', ...adminOnly, dashboard.admin);

export default router;
