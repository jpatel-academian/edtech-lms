const toCamel = (key) => key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());

/**
 * Convert a database row's snake_case keys to camelCase.
 * @param {Record<string, any>} row
 */
export const camelKeys = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [toCamel(k), v]));
