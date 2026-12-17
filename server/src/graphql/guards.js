import ApiError from '../utils/ApiError.js';
import { ROLES } from '../constants/index.js';
import { assertCourseExists } from '../services/courseService.js';
import { getEnrollmentStatus } from '../services/enrollmentService.js';
import { assertIds } from './validation/common.js';

/** Logged-in user or 401. Re-throws JWT problems (expired / invalid) found by the context. */
export const requireAuth = (ctx) => {
  if (ctx.user) return ctx.user;
  throw ctx.authError || ApiError.unauthorized('Please log in to continue');
};

/** Logged-in user with one of `roles`, else 401 / 403. */
const requireRole = (ctx, ...roles) => {
  const user = requireAuth(ctx);
  if (!roles.includes(user.role)) throw ApiError.forbidden('Only authorized users can perform this action');
  return user;
};

export const requireAdmin = (ctx) => requireRole(ctx, ROLES.ADMIN);
export const requireStudent = (ctx) => requireRole(ctx, ROLES.STUDENT);

/**
 * Course content guard for an already authenticated user: admins always pass,
 * students must be enrolled.
 * @returns {Promise<any>} The same user.
 */
export const requireEnrollment = async (user, courseId) => {
  assertIds({ courseId });
  if (user.role === ROLES.ADMIN) {
    await assertCourseExists(courseId);
    return user;
  }

  // Independent checks: run together. A missing course reports 404 before "not enrolled".
  const [, { enrolled }] = await Promise.all([assertCourseExists(courseId), getEnrollmentStatus(user.id, courseId)]);
  if (!enrolled) throw ApiError.forbidden('Enroll in this course to access its content');
  return user;
};

/** Shortcut: any logged-in user (admin or enrolled student) may access the course content. */
export const requireCourseAccess = (ctx, courseId) => requireEnrollment(requireAuth(ctx), courseId);
