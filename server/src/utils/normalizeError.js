/** Errors raised by PL/pgSQL functions (`RAISE EXCEPTION ... USING ERRCODE`) -> HTTP-like status. */
const FUNCTION_ERROR_STATUS = { EC400: 400, EC403: 403, EC404: 404, EC409: 409 };

/** `users_email_key` -> `email`, `posts_body_check` -> `body`. */
const readable = (name = '') => name.replace(/_(key|check|pkey|fkey)$/, '').replace(/^[a-z]+_/, '').replace(/_/g, ' ');

/**
 * Turn any thrown error (ApiError, PostgreSQL, JWT, ...) into one common shape.
 * Shared by the Express error handler and the GraphQL error formatter.
 * @param {any} err
 * @returns {{status:number, message:string, errors:Array<{field?:string,message:string}>}}
 */
export const normalizeError = (err) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  const errors = err.errors || [];

  if (FUNCTION_ERROR_STATUS[err.code]) {
    status = FUNCTION_ERROR_STATUS[err.code];
  } else if (err.code === '23505') {            // unique_violation
    status = 409;
    message = `Duplicate value for ${readable(err.constraint) || 'field'}`;
  } else if (err.code === '23503') {            // foreign_key_violation
    status = 404;
    message = 'Related record not found';
  } else if (err.code === '23502') {            // not_null_violation
    status = 400;
    message = `${err.column || 'A required field'} is required`;
  } else if (err.code === '23514') {            // check_violation
    status = 400;
    message = `Invalid value for ${readable(err.constraint) || 'field'}`;
  } else if (err.code === '22P02') {            // invalid_text_representation (bad uuid / enum)
    status = 400;
    message = 'Invalid value';
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Invalid token, please log in again';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Session expired, please log in again';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  }
  return { status, message, errors };
};
