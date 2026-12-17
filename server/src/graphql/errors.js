import { unwrapResolverError } from '@apollo/server/errors';
import env from '../config/env.js';
import { normalizeError } from '../utils/normalizeError.js';

const CODE_BY_STATUS = {
  400: 'BAD_USER_INPUT',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
};

/**
 * Apollo `formatError`: maps app / PostgreSQL / JWT errors to GraphQL errors with
 * `extensions: { code, status, errors }`. GraphQL's own validation errors pass through.
 */
export const formatError = (formatted, error) => {
  const original = unwrapResolverError(error);
  const isAppError = original !== error; // thrown from a resolver/service
  if (!isAppError) return formatted;

  const { status, message, errors } = normalizeError(original);
  const hide = status >= 500 && env.nodeEnv === 'production';
  if (status >= 500 && env.nodeEnv !== 'test') console.error(original);

  return {
    ...formatted,
    message: hide ? 'Internal server error' : message,
    extensions: {
      code: CODE_BY_STATUS[status] || 'INTERNAL_SERVER_ERROR',
      status,
      ...(errors.length && { errors }),
    },
  };
};
