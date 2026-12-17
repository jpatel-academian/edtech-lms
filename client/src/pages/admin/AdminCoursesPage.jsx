import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { ADMIN_DASHBOARD, COURSES, DELETE_COURSE } from '../../api/graphql/index.js';
import useDebounce from '../../hooks/useDebounce.js';
import useMutate from '../../hooks/useMutate.js';
import QueryResult from '../../components/common/QueryResult.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import CourseTable from '../../components/admin/CourseTable.jsx';

const STATS = ['courses', 'students', 'enrollments', 'attempts'];

/** Admin home: overview counters + course table with add / edit / delete. */
export default function AdminCoursesPage() {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const stats = useQuery(ADMIN_DASHBOARD);
  const courses = useQuery(COURSES, { variables: { search: debounced || undefined, limit: 50 } });
  const [deleteCourse] = useMutate(DELETE_COURSE, { refetchQueries: ['Courses', 'AdminDashboard'] });

  const remove = async (course) => {
    if (!window.confirm(`Delete "${course.title}" and all its lessons, quiz and enrollments?`)) return;
    await deleteCourse({ id: course.id }, { success: 'Course deleted' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Manage Courses</h1>
        <Link to="/admin/courses/new" className="btn-primary">+ Add course</Link>
      </div>

      {stats.data && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {STATS.map((k) => <StatCard key={k} label={k} value={stats.data.adminDashboard[k]} />)}
        </div>
      )}

      <input className="input max-w-sm" placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <QueryResult query={courses}>
        {({ courses: page }) => <CourseTable courses={page.courses} onDelete={remove} />}
      </QueryResult>
    </div>
  );
}
