import { Link } from 'react-router-dom';
import { enrollmentApi } from '../../api/services.js';
import useFetch from '../../hooks/useFetch.js';
import CourseCard from '../../components/course/CourseCard.jsx';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';

/** All courses the student is enrolled in. */
export default function MyCoursesPage() {
  const { data, loading, error, reload } = useFetch(enrollmentApi.mine, []);
  if (loading) return <Loader />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">My Courses</h1>
      {data.length === 0 ? (
        <p className="text-slate-500">Nothing here yet. <Link to="/" className="text-brand-700 underline">Find a course</Link></p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((e) => (
            <CourseCard key={e._id} course={{ ...e.course, lessonCount: e.totalLessons }} progress={e.progress}
              to={`/learn/${e.course._id}`} actionLabel={e.status === 'completed' ? 'Review' : 'Continue'} />
          ))}
        </div>
      )}
    </div>
  );
}
