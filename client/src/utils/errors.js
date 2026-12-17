import { CombinedGraphQLErrors } from '@apollo/client';

/** GraphQL errors from the API, or from a non-2xx response body (e.g. 400 validation). */
const getGraphQLErrors = (err) => {
  if (CombinedGraphQLErrors.is(err)) return err.errors;
  try {
    return JSON.parse(err?.bodyText || '{}').errors || [];
  } catch {
    return [];
  }
};

/**
 * Extract a user-friendly message from an Apollo / GraphQL error.
 * @param {unknown} err
 * @returns {string}
 */
export const getErrorMessage = (err) => {
  const first = getGraphQLErrors(err)[0];
  if (first?.message) return first.message;
  if (err instanceof TypeError || err?.name === 'ServerError') return 'Cannot reach the server. Please check your connection.';
  return err?.message || 'Something went wrong';
};

/**
 * Convert API field errors to `{ field: message }` for inline form display.
 * @param {unknown} err
 * @returns {Record<string,string>}
 */
export const getFieldErrors = (err) =>
  Object.fromEntries(
    (getGraphQLErrors(err)[0]?.extensions?.errors || []).filter((e) => e.field).map((e) => [e.field, e.message])
  );

/**
 * True when the API answered NOT_FOUND (as opposed to a network or server failure).
 * @param {unknown} err
 */
export const isNotFound = (err) => getGraphQLErrors(err).some((e) => e.extensions?.code === 'NOT_FOUND');
