import { COURSES } from '../../api/graphql/index.js';
import usePagedQuery from '../../hooks/usePagedQuery.js';
import Pagination from '../common/Pagination.jsx';
import QueryResult from '../common/QueryResult.jsx';
import CourseCard from './CourseCard.jsx';

/**
 * Paginated course catalog for the given filters. Change the component `key`
 * when filters change to go back to page 1.
 * @param {{search?: string, level?: string}} props
 */
export default function CourseGrid({ search, level }) {
  const result = usePagedQuery(COURSES, { search, level }, 9);
  return (
    <QueryResult query={result}>
      {(data) => {
        const { courses, pagination } = data.courses;
        if (courses.length === 0) return <p className="py-10 text-center text-slate-500">No courses found.</p>;
        return (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => <CourseCard key={c.id} course={c} />)}
            </div>
            <Pagination page={result.page} pages={pagination.pages} onChange={result.setPage} />
          </div>
        );
      }}
    </QueryResult>
  );
}
