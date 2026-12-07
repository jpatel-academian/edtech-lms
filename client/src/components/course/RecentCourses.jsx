import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearRecent, selectRecentCourses } from '../../store/recentCoursesSlice.js';

/** "Recently viewed" strip, read from the Redux store. */
export default function RecentCourses() {
  const items = useSelector(selectRecentCourses);
  const dispatch = useDispatch();
  if (items.length === 0) return null;

  return (
    <div className="card">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">Recently viewed</h2>
        <button className="text-xs text-slate-500 hover:underline" onClick={() => dispatch(clearRecent())}>Clear</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((c) => (
          <Link key={c._id} to={`/courses/${c._id}`} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700 hover:underline">
            {c.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
