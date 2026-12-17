import { useEffect, useState } from 'react';
import { useQuery } from '@apollo/client/react';

/** The list in a paged result: first array in `{ [operation]: { <items>: [...], pagination } }`. */
const findList = (data) => Object.values(Object.values(data ?? {})[0] ?? {}).find(Array.isArray);

/**
 * `useQuery` plus page state for `{ page, limit }` paginated queries.
 * Keeps the previous page on screen while the next one loads, and steps back
 * when the current page becomes empty (e.g. its last item was deleted).
 * @param {import('@apollo/client').DocumentNode} document
 * @param {object} [variables] Extra variables (filters).
 * @param {number} [limit]
 */
export default function usePagedQuery(document, variables = {}, limit = 10) {
  const [page, setPage] = useState(1);
  const query = useQuery(document, { variables: { ...variables, page, limit } });
  const data = query.data ?? query.previousData;

  const empty = !query.loading && findList(query.data)?.length === 0;
  useEffect(() => {
    if (empty && page > 1) setPage(page - 1);
  }, [empty, page]);

  return { ...query, data, page, setPage };
}
