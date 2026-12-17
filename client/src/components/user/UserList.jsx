import usePagedQuery from '../../hooks/usePagedQuery.js';
import Pagination from '../common/Pagination.jsx';
import QueryResult from '../common/QueryResult.jsx';
import UserCard from './UserCard.jsx';

/**
 * Paginated grid of users for a `UserPage` query (`users`, `followers` or `following`).
 * Change the component `key` to reset to page 1 when `variables` change.
 * @param {{query: import('@apollo/client').DocumentNode, field: string, variables?: object, emptyText?: string}} props
 */
export default function UserList({ query, field, variables, emptyText = 'Nobody here yet.' }) {
  const result = usePagedQuery(query, variables, 12);
  return (
    <QueryResult query={result}>
      {(data) => {
        const { users, pagination } = data[field];
        if (users.length === 0) return <p className="py-10 text-center text-slate-500">{emptyText}</p>;
        return (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">{users.map((u) => <UserCard key={u.id} user={u} />)}</div>
            <Pagination page={result.page} pages={pagination.pages} onChange={result.setPage} />
          </div>
        );
      }}
    </QueryResult>
  );
}
