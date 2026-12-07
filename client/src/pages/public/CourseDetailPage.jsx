import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { courseViewed } from '../../store/recentCoursesSlice.js';
import toast from 'react-hot-toast';
import { courseApi, enrollmentApi } from '../../api/services.js';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../utils/errors.js';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';

/** Course details with enroll / continue actions depending on role and state. */
export default function CourseDetailPage() {
  const { courseId } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [enrolling, setEnrolling] = useState(false);

  const dispatch = useDispatch();

  const course = useFetch(() => courseApi.get(courseId), [courseId]);
  useEffect(() => {
    if (course.data) dispatch(courseViewed({ _id: course.data._id, title: course.data.title }));
  }, [course.data, dispatch]);
  const status = useFetch(
    () => (user && !isAdmin ? enrollmentApi.status(courseId) : Promise.resolve({ enrolled: false })),
    [courseId, user?.id]
  );

  const handleEnroll = async () => {
    if (!user) return navigate('/login', { state: { from: { pathname: `/courses/${courseId}` } } });
    setEnrolling(true);
    try {
      await enrollmentApi.enroll(courseId);
      toast.success('Enrolled successfully!');
      status.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      status.reload(); // e.g. already enrolled -> sync UI
    } finally {
      setEnrolling(false);
    }
  };

  if (course.loading) return <Loader />;
  if (course.error) return <ErrorMessage message={course.error} onRetry={course.reload} />;
  const c = course.data;
  const enrolled = status.data?.enrolled;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="card lg:col-span-2">
        <div className="mb-3 flex items-center gap-2 text-xs">
          <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700">{c.category}</span>
          <span className="text-slate-500">{c.level}</span>
        </div>
        <h1 className="text-3xl font-bold">{c.title}</h1>
        <p className="mt-1 text-sm text-slate-500">By {c.instructor?.name || 'Instructor'}</p>
        <p className="mt-5 whitespace-pre-line text-slate-700">{c.description}</p>
      </div>

      <aside className="card h-fit space-y-4">
        <ul className="space-y-1 text-sm text-slate-600">
          <li>📚 {c.lessonCount} lessons</li>
          <li>📝 {c.hasQuiz ? 'Includes a quiz' : 'No quiz yet'}</li>
        </ul>
        {isAdmin ? (
          <div className="space-y-2">
            <Link to={`/admin/courses/${c._id}/lessons`} className="btn-primary w-full">Manage lessons</Link>
            <Link to={`/learn/${c._id}`} className="btn-outline w-full">Preview lessons</Link>
          </div>
        ) : enrolled ? (
          <Link to={`/learn/${c._id}`} className="btn-primary w-full">Continue learning</Link>
        ) : (
          <button onClick={handleEnroll} disabled={enrolling || status.loading} className="btn-primary w-full">
            {enrolling ? 'Enrolling...' : user ? 'Enroll now' : 'Login to enroll'}
          </button>
        )}
      </aside>
    </div>
  );
}
