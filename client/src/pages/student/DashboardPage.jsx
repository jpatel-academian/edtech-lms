import { Link } from 'react-router-dom';
import { dashboardApi } from '../../api/services.js';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import EnrolledCourseCard from '../../components/dashboard/EnrolledCourseCard.jsx';
import QuizScoresTable from '../../components/dashboard/QuizScoresTable.jsx';

/** Student dashboard: stats, enrolled/completed courses and quiz scores. */
export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(dashboardApi.student, []);

  if (loading) return <Loader />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;
  const { stats, enrolledCourses, completedCourses, quizScores } = data;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Hello, {user.name} 👋</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Enrolled" value={stats.enrolled} />
        <StatCard label="Completed" value={stats.completed} />
        <StatCard label="In progress" value={stats.inProgress} />
        <StatCard label="Avg. progress" value={`${stats.averageProgress}%`} />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Enrolled courses</h2>
        {enrolledCourses.length === 0 ? (
          <p className="text-slate-500">You have not enrolled in any course. <Link to="/" className="text-brand-700 underline">Browse courses</Link></p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {enrolledCourses.map((e) => <EnrolledCourseCard key={e._id} enrollment={e} />)}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Completed courses ({completedCourses.length})</h2>
        {completedCourses.length === 0 ? (
          <p className="text-slate-500">No completed courses yet. Keep going!</p>
        ) : (
          <ul className="card divide-y divide-slate-100">
            {completedCourses.map((e) => <li key={e._id} className="py-2">✅ {e.course.title}</li>)}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Quiz scores (best attempt)</h2>
        {quizScores.length === 0 ? <p className="text-slate-500">No quizzes attempted yet.</p> : <QuizScoresTable scores={quizScores} />}
      </section>
    </div>
  );
}
