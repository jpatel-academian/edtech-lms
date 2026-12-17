import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { normalizeError } from '../utils/normalizeError.js';

/** 404 for unknown routes. */
export const notFoundHandler = (req, _res, next) =>
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));

/** Express error handler for non-GraphQL routes (health check, malformed JSON). */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  const { status, message, errors } = normalizeError(err);
  if (status >= 500 && env.nodeEnv !== 'test') console.error(err);

  res.status(status).json({
    success: false,
    message: status >= 500 && env.nodeEnv === 'production' ? 'Internal server error' : message,
    ...(errors.length && { errors }),
  });
};
