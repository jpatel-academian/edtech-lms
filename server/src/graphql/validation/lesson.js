import { checkTextFields, createChecker, isMissing, sanitize } from './common.js';

const TEXT_FIELDS = [['title', 'Lesson title'], ['content', 'Lesson content']];

/**
 * Validate lesson input and return it sanitized.
 * @param {object} input
 * @param {{partial?: boolean}} [opts] `partial` for updates.
 */
export const validateLesson = (input, { partial = false } = {}) => {
  const c = createChecker();
  checkTextFields(c, input, TEXT_FIELDS, partial);
  if (!isMissing(input.order)) c.check('order', input.order >= 1, 'Order must be a positive integer');
  c.done();
  return sanitize(input);
};
