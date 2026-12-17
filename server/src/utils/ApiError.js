/**
 * Operational error carrying an HTTP status code.
 * Thrown from services/guards and formatted into a GraphQL error (see graphql/errors.js).
 */
export default class ApiError extends Error {
  /**
   * @param {number} statusCode HTTP status code.
   * @param {string} message Human readable message.
   * @param {Array<{field?:string,message:string}>} [errors] Field level errors.
   */
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }

  static badRequest(msg, errors) { return new ApiError(400, msg, errors); }
  static unauthorized(msg = 'Authentication required') { return new ApiError(401, msg); }
  static forbidden(msg = 'You are not allowed to perform this action') { return new ApiError(403, msg); }
  static notFound(msg = 'Resource not found') { return new ApiError(404, msg); }
  static conflict(msg) { return new ApiError(409, msg); }
}
