import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

/**
 * Collects express-validator results and forwards a 400 ApiError with
 * field-level messages when validation fails.
 */
const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(ApiError.badRequest(errors[0].message, errors));
};

export default validate;
