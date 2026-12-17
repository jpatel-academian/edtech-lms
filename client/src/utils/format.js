/**
 * Format an ISO date-time for display.
 * @param {string} iso
 * @returns {string} e.g. "Dec 11, 2026"
 */
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
