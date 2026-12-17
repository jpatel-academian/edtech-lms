import { useState } from 'react';
import { COURSE_LEVELS } from '../../constants/index.js';
import useDebounce from '../../hooks/useDebounce.js';
import CourseGrid from '../../components/course/CourseGrid.jsx';
import RecentCourses from '../../components/course/RecentCourses.jsx';

/** Public course catalog with debounced search and a level filter. */
export default function CoursesPage() {
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const debounced = useDebounce(search);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Explore Courses</h1>
        <p className="text-slate-600">Browse our catalog and start learning today.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input className="input" placeholder="Search by title, topic or category..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input sm:w-48" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">All levels</option>
          {COURSE_LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>

      <RecentCourses />
      <CourseGrid key={`${debounced}|${level}`} search={debounced || undefined} level={level || undefined} />
    </div>
  );
}
