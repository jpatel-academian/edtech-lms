import usePagedQuery from '../../hooks/usePagedQuery.js';
import Pagination from '../common/Pagination.jsx';
import QueryResult from '../common/QueryResult.jsx';
import PostCard from './PostCard.jsx';

/**
 * Paginated list of posts for a `PostPage` query (`posts` or `feed`).
 * Change the component `key` to reset to page 1 when `variables` change.
 * @param {{query: import('@apollo/client').DocumentNode, field: string, variables?: object, emptyText?: import('react').ReactNode}} props
 */
export default function PostFeed({ query, field, variables, emptyText = 'No posts yet.' }) {
  const result = usePagedQuery(query, variables);
  return (
    <QueryResult query={result}>
      {(data) => {
        const { posts, pagination } = data[field];
        if (posts.length === 0) return <p className="py-10 text-center text-slate-500">{emptyText}</p>;
        return (
          <div className="space-y-4">
            {posts.map((p) => <PostCard key={p.id} post={p} />)}
            <Pagination page={result.page} pages={pagination.pages} onChange={result.setPage} />
          </div>
        );
      }}
    </QueryResult>
  );
}
