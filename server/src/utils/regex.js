/**
 * Escape user input so it can be safely embedded in a RegExp.
 * @param {string} text
 * @returns {string}
 */
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Build a case-insensitive "contains" RegExp from user input.
 * @param {string} text
 * @returns {RegExp}
 */
export const containsRegex = (text) => new RegExp(escapeRegex(text.trim()), 'i');

/**
 * Build a case-insensitive exact-match RegExp from user input.
 * @param {string} text
 * @returns {RegExp}
 */
export const exactRegex = (text) => new RegExp(`^${escapeRegex(text.trim())}$`, 'i');
