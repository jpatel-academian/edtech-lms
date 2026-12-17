import { one } from '../config/db.js';

/**
 * `%term%` pattern for ILIKE, with LIKE wildcards in `term` escaped.
 * @param {string} term
 */
export const likePattern = (term) => `%${term.replace(/[\\%_]/g, '\\$&')}%`;

/**
 * UPDATE only the whitelisted columns that are present in `data`, and return the row (null if none matched).
 * Table and column names come from code, never from user input; values are always parameterised.
 * @param {string} table
 * @param {Record<string,string>} columns Allowed input key -> column name.
 * @param {Record<string,any>} data Input (keys that are `undefined` are skipped).
 * @param {Record<string,any>} where Column -> value, combined with AND.
 * @param {string} [returning] Columns to return.
 */
export const updateRow = async (table, columns, data, where, returning = '*') => {
  const sets = Object.entries(columns).filter(([key]) => data[key] !== undefined);
  const conditions = Object.entries(where);
  const values = [...sets.map(([key]) => data[key]), ...conditions.map(([, value]) => value)];
  const whereSql = conditions.map(([column], i) => `${column} = $${sets.length + i + 1}`).join(' AND ');

  if (sets.length === 0) return one(`SELECT ${returning} FROM ${table} WHERE ${whereSql}`, values);
  const setSql = sets.map(([, column], i) => `${column} = $${i + 1}`).join(', ');
  return one(`UPDATE ${table} SET ${setSql} WHERE ${whereSql} RETURNING ${returning}`, values);
};
