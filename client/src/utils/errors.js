/**
 * Extract a user-friendly message from an axios error.
 * @param {unknown} err
 * @returns {string}
 */
export const getErrorMessage = (err) => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.request) return 'Cannot reach the server. Please check your connection.';
  return err?.message || 'Something went wrong';
};

/**
 * Convert API field errors to `{ field: message }` for inline form display.
 * @param {unknown} err
 * @returns {Record<string,string>}
 */
export const getFieldErrors = (err) =>
  Object.fromEntries((err?.response?.data?.errors || []).filter((e) => e.field).map((e) => [e.field, e.message]));
