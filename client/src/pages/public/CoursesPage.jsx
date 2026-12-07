import { useEffect, useState } from 'react';
import { courseApi } from '../../api/services.js';
import { COURSE_LEVELS } from '../../constants/index.js';
import useFetch from '../../hooks/useFetch.js';
import CourseCard from '../../components/course/CourseCard.jsx';
import RecentCourses from '../../components/course/RecentCourses.jsx';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';

/** Public course catalog with debounced search and pagination. */
export default function CoursesPage() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [level, setLevel] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const { data, loading, error, reload } = useFetch(
    () => courseApi.list({ search: debounced || undefined, level: level || undefined, page, limit: 9 }),
    [debounced, level, page]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Explore Courses</h1>
        <p className="text-slate-600">Browse our catalog and start learning today.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input className="input" placeholder="Search by title, topic or category..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input sm:w-48" value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}>
          <option value="">All levels</option>
          {COURSE_LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>

      <RecentCourses />
      <ErrorMessage message={error} onRetry={reload} />
      {loading && <Loader />}
      {!loading && data && (
        <>
          {data.courses.length === 0 ? (
            <p className="py-10 text-center text-slate-500">No courses found.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.courses.map((c) => <CourseCard key={c._id} course={c} />)}
            </div>
          )}
          {data.pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button className="btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="text-sm text-slate-600">Page {page} of {data.pagination.pages}</span>
              <button className="btn-outline" disabled={page >= data.pagination.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
