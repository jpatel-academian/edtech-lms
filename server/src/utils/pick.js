/**
 * Return a copy of `obj` containing only the whitelisted keys.
 * Used to stop clients from updating fields they must not touch (mass-assignment).
 * @param {Record<string, any>} obj
 * @param {string[]} keys Allowed keys.
 * @returns {Record<string, any>}
 */
const pick = (obj = {}, keys = []) =>
  Object.fromEntries(Object.entries(obj).filter(([key]) => keys.includes(key)));

export default pick;
