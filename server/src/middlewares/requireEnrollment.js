import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ROLES } from '../constants/index.js';

/**
 * Guards course content (lessons, quiz). Admins always pass; students must
 * be enrolled in `req.params.courseId`. Attaches `req.enrollment` for students.
 */
const requireEnrollment = asyncHandler(async (req, _res, next) => {
  const { courseId } = req.params;
  const course = await Course.findById(courseId).select('_id');
  if (!course) throw ApiError.notFound('Course not found');

  if (req.user.role === ROLES.ADMIN) return next();

  const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
  if (!enrollment) throw ApiError.forbidden('Enroll in this course to access its content');

  req.enrollment = enrollment;
  next();
});

export default requireEnrollment;
