import { PAGINATION } from '../../constants/index.js';
import ApiError from '../../utils/ApiError.js';
import { isUuid } from '../../utils/uuid.js';

/** Collects field errors and throws one 400 `ApiError` listing all of them. */
export const createChecker = () => {
  const errors = [];
  return {
    /** Record `message` for `field` when `ok` is false. */
    check(field, ok, message) {
      if (!ok) errors.push({ field, message });
    },
    /** Throw if anything failed. */
    done() {
      if (errors.length) throw ApiError.badRequest(errors[0].message, errors);
    },
  };
};

export const isBlank = (v) => typeof v !== 'string' || v.trim() === '';
export const isMissing = (v) => v === undefined || v === null;
export const trim = (v) => (typeof v === 'string' ? v.trim() : v);

/**
 * Drop null / undefined values and trim strings.
 * @param {Record<string, any>} input
 */
export const sanitize = (input) =>
  Object.fromEntries(Object.entries(input).filter(([, v]) => !isMissing(v)).map(([k, v]) => [k, trim(v)]));

/**
 * Require non-blank text fields. With `partial` (updates) only provided fields are checked.
 * @param {ReturnType<typeof createChecker>} checker
 * @param {Record<string, any>} input
 * @param {Array<[string, string]>} fields `[field, label]` pairs.
 * @param {boolean} partial
 */
export const checkTextFields = (checker, input, fields, partial = false) =>
  fields.forEach(([field, label]) => {
    if (partial && isMissing(input[field])) return;
    checker.check(field, !isBlank(input[field]), partial ? `${label} cannot be empty` : `${label} is required`);
  });

/**
 * Assert that every value is a valid UUID. Usage: `assertIds({ courseId, lessonId })`.
 * @param {Record<string, string>} ids Map of argument name -> id.
 * @throws {ApiError} 400 `Invalid <name>` for the first bad id.
 */
export const assertIds = (ids) =>
  Object.entries(ids).forEach(([name, id]) => {
    if (!isUuid(id)) throw ApiError.badRequest(`Invalid ${name}`, [{ field: name, message: `Invalid ${name}` }]);
  });

/** Validate optional `page` / `limit` arguments. */
export const validatePaging = ({ page, limit }) => {
  const c = createChecker();
  if (!isMissing(page)) c.check('page', page >= 1 && page <= PAGINATION.MAX_PAGE, `page must be 1-${PAGINATION.MAX_PAGE}`);
  if (!isMissing(limit)) c.check('limit', limit >= 1 && limit <= PAGINATION.MAX_LIMIT, `limit must be 1-${PAGINATION.MAX_LIMIT}`);
  c.done();
};
