/**
 * Send a uniform success response.
 * @param {import('express').Response} res
 * @param {number} status HTTP status.
 * @param {string} message
 * @param {*} [data]
 */
export const sendSuccess = (res, status, message, data) =>
  res.status(status).json({ success: true, message, ...(data !== undefined && { data }) });
