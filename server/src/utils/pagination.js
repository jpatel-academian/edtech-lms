import { PAGINATION } from '../constants/index.js';

/**
 * Normalise page/limit query params into safe integers.
 * @param {{page?:string|number, limit?:string|number}} query
 * @returns {{page:number, limit:number, skip:number}}
 */
export const getPagination = ({ page, limit } = {}) => {
  const p = Math.max(parseInt(page, 10) || PAGINATION.DEFAULT_PAGE, 1);
  const l = Math.min(Math.max(parseInt(limit, 10) || PAGINATION.DEFAULT_LIMIT, 1), PAGINATION.MAX_LIMIT);
  return { page: p, limit: l, skip: (p - 1) * l };
};

/**
 * Build the pagination block returned to clients.
 * @param {number} page
 * @param {number} limit
 * @param {number} total Total matching documents.
 */
export const buildPageMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.ceil(total / limit) || 1,
});
