import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import toast from 'react-hot-toast';
import { COMPLETE_LESSON, COURSE, LESSONS, MY_ENROLLMENTS } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ENROLLMENT_STATUS } from '../../constants/index.js';
import useMutate from '../../hooks/useMutate.js';
import { getErrorMessage } from '../../utils/errors.js';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import ProgressBar from '../../components/common/ProgressBar.jsx';
import LessonSidebar from '../../components/lesson/LessonSidebar.jsx';
import LessonContent from '../../components/lesson/LessonContent.jsx';

/**
 * Lesson player. The API rejects (403) users who are not enrolled;
 * we surface that message and link back to the course page.
 */
export default function LessonViewerPage() {
  const { courseId } = useParams();
  const { isAdmin } = useAuth();
  const [activeId, setActiveId] = useState(null);
  const [completed, setCompleted] = useState([]);

  const course = useQuery(COURSE, { variables: { id: courseId } });
  const lessons = useQuery(LESSONS, { variables: { courseId } });
  const enrollments = useQuery(MY_ENROLLMENTS, { skip: isAdmin });
  const [complete, saving] = useMutate(COMPLETE_LESSON, { refetchQueries: ['MyEnrollments', 'StudentDashboard'] });

  const list = lessons.data?.lessons;
  useEffect(() => {
    if (list?.length && !activeId) setActiveId(list[0].id);
  }, [list, activeId]);

  useEffect(() => {
    const mine = enrollments.data?.myEnrollments.find((e) => e.course.id === courseId);
    if (mine) setCompleted(mine.completedLessons);
  }, [enrollments.data, courseId]);

  const error = lessons.error || course.error;
  if (!list || !course.data) {
    if (!error) return <Loader />;
    return (
      <div className="space-y-4">
        <ErrorMessage message={getErrorMessage(error)} />
        <Link to={`/courses/${courseId}`} className="btn-primary">Go to course page</Link>
      </div>
    );
  }

  const { title, hasQuiz } = course.data.course;
  const active = list.find((l) => l.id === activeId);
  const doneCount = completed.filter((id) => list.some((l) => l.id === id)).length;
  const progress = list.length ? Math.round((doneCount / list.length) * 100) : 0;

  const markComplete = async () => {
    const data = await complete({ courseId, lessonId: active.id });
    if (!data) return;
    const res = data.completeLesson;
    setCompleted(res.completedLessons);
    toast.success(res.status === ENROLLMENT_STATUS.COMPLETED ? '🎉 Course completed!' : 'Lesson marked as completed');
    const next = list[list.findIndex((l) => l.id === active.id) + 1];
    if (next) setActiveId(next.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{title}</h1>
        <div className="flex gap-2">
          <Link to={`/courses/${courseId}/discussion`} className="btn-outline">💬 Discussion</Link>
          {hasQuiz && <Link to={`/learn/${courseId}/quiz`} className="btn-primary">📝 Take quiz</Link>}
        </div>
      </div>
      {!isAdmin && <ProgressBar value={progress} />}

      <div className="grid gap-5 md:grid-cols-4">
        <LessonSidebar lessons={list} activeId={activeId} completedIds={completed} onSelect={setActiveId} />
        <LessonContent
          lesson={active}
          done={active ? completed.includes(active.id) : false}
          canComplete={!isAdmin}
          saving={saving}
          onComplete={markComplete}
        />
      </div>
    </div>
  );
}
