import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { courseApi, dashboardApi } from '../../api/services.js';
import useFetch from '../../hooks/useFetch.js';
import { getErrorMessage } from '../../utils/errors.js';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import CourseTable from '../../components/admin/CourseTable.jsx';

/** Admin home: overview counters + course table with add / edit / delete. */
export default function AdminCoursesPage() {
  const [search, setSearch] = useState('');
  const stats = useFetch(dashboardApi.admin, []);
  const { data, loading, error, reload } = useFetch(() => courseApi.list({ search: search || undefined, limit: 50 }), [search]);

  const remove = async (course) => {
    if (!window.confirm(`Delete "${course.title}" and all its lessons, quiz and enrollments?`)) return;
    try {
      await courseApi.remove(course._id);
      toast.success('Course deleted');
      reload();
      stats.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Manage Courses</h1>
        <Link to="/admin/courses/new" className="btn-primary">+ Add course</Link>
      </div>

      {stats.data && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Object.entries(stats.data).map(([k, v]) => <StatCard key={k} label={k} value={v} />)}
        </div>
      )}

      <input className="input max-w-sm" placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <ErrorMessage message={error} onRetry={reload} />
      {loading ? <Loader /> : data && <CourseTable courses={data.courses} onDelete={remove} />}
    </div>
  );
}
