import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { COURSE, ENROLL } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useEnrollment from '../../hooks/useEnrollment.js';
import useMutate from '../../hooks/useMutate.js';
import { courseViewed } from '../../store/recentCoursesSlice.js';
import QueryResult from '../../components/common/QueryResult.jsx';

/** Course details with enroll / continue actions depending on role and state. */
export default function CourseDetailPage() {
  const { courseId } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const course = useQuery(COURSE, { variables: { id: courseId } });
  const { enrolled, canAccess, loading: checking, refetch } = useEnrollment(courseId);
  const [enroll, enrolling] = useMutate(ENROLL);

  const { id, title } = course.data?.course ?? {};
  useEffect(() => {
    if (id) dispatch(courseViewed({ id, title }));
  }, [id, title, dispatch]);

  const handleEnroll = async () => {
    if (!user) return navigate('/login', { state: { from: { pathname: `/courses/${courseId}` } } });
    await enroll({ courseId }, { success: 'Enrolled successfully!' });
    refetch(); // also syncs the button when the API says "already enrolled"
  };

  return (
    <QueryResult query={course}>
      {({ course: c }) => (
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
                <Link to={`/admin/courses/${c.id}/lessons`} className="btn-primary w-full">Manage lessons</Link>
                <Link to={`/learn/${c.id}`} className="btn-outline w-full">Preview lessons</Link>
              </div>
            ) : enrolled ? (
              <Link to={`/learn/${c.id}`} className="btn-primary w-full">Continue learning</Link>
            ) : (
              <button onClick={handleEnroll} disabled={enrolling || checking} className="btn-primary w-full">
                {enrolling ? 'Enrolling...' : user ? 'Enroll now' : 'Login to enroll'}
              </button>
            )}
            {canAccess && <Link to={`/courses/${c.id}/discussion`} className="btn-outline w-full">💬 Discussion</Link>}
          </aside>
        </div>
      )}
    </QueryResult>
  );
}
