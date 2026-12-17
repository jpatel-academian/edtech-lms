import { Link } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { STUDENT_DASHBOARD } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import QueryResult from '../../components/common/QueryResult.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import EnrolledCourseCard from '../../components/dashboard/EnrolledCourseCard.jsx';
import QuizScoresTable from '../../components/dashboard/QuizScoresTable.jsx';

/** Student dashboard: stats, enrolled/completed courses and quiz scores. */
export default function DashboardPage() {
  const { user } = useAuth();
  const dashboard = useQuery(STUDENT_DASHBOARD);

  return (
    <QueryResult query={dashboard}>
      {({ studentDashboard: { stats, enrolledCourses, completedCourses, quizScores } }) => (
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
                {enrolledCourses.map((e) => <EnrolledCourseCard key={e.id} enrollment={e} />)}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">Completed courses ({completedCourses.length})</h2>
            {completedCourses.length === 0 ? (
              <p className="text-slate-500">No completed courses yet. Keep going!</p>
            ) : (
              <ul className="card divide-y divide-slate-100">
                {completedCourses.map((e) => <li key={e.id} className="py-2">✅ {e.course.title}</li>)}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">Quiz scores (best attempt)</h2>
            {quizScores.length === 0 ? <p className="text-slate-500">No quizzes attempted yet.</p> : <QuizScoresTable scores={quizScores} />}
          </section>
        </div>
      )}
    </QueryResult>
  );
}
