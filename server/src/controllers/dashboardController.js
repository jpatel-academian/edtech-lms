import * as dashboardService from '../services/dashboardService.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/** GET /dashboard/student */
export const student = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Dashboard fetched', await dashboardService.studentDashboard(req.user._id)));

/** GET /dashboard/admin */
export const admin = asyncHandler(async (_req, res) =>
  sendSuccess(res, 200, 'Dashboard fetched', await dashboardService.adminDashboard()));
