import { COURSE_LEVELS } from '../../constants/index.js';
import { checkTextFields, createChecker, isMissing, sanitize, validatePaging } from './common.js';

const TEXT_FIELDS = [['title', 'Title'], ['description', 'Description'], ['category', 'Category']];

/**
 * Validate create / update input and return it sanitized.
 * @param {object} input
 * @param {{partial?: boolean}} [opts] `partial` for updates (only provided fields are checked).
 */
export const validateCourse = (input, { partial = false } = {}) => {
  const c = createChecker();
  checkTextFields(c, input, TEXT_FIELDS, partial);
  if (!isMissing(input.level)) c.check('level', COURSE_LEVELS.includes(input.level), 'Invalid level');
  c.done();
  return sanitize(input);
};

/** Validate the course list arguments (paging and level filter). */
export const validateCourseList = ({ page, limit, level }) => {
  validatePaging({ page, limit });
  if (!isMissing(level) && level !== '') {
    const c = createChecker();
    c.check('level', COURSE_LEVELS.includes(level), 'Invalid level');
    c.done();
  }
};
