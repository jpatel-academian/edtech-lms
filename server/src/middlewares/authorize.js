import ApiError from '../utils/ApiError.js';

/**
 * Role-based access control. Must run after `authenticate`.
 * @param {...string} roles Allowed roles.
 * @returns {import('express').RequestHandler}
 */
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden('Only authorized users can perform this action'));
  }
  next();
};

export default authorize;
