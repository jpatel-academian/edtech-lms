import * as authService from '../services/authService.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/** POST /auth/register */
export const register = asyncHandler(async (req, res) =>
  sendSuccess(res, 201, 'Registration successful', await authService.register(req.body)));

/** POST /auth/login */
export const login = asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Login successful', await authService.login(req.body)));

/** GET /auth/me */
export const me = (req, res) => {
  const { _id, name, email, role } = req.user;
  sendSuccess(res, 200, 'Current user', { user: { id: _id, name, email, role } });
};
