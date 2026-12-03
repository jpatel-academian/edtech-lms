import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { courseApi, enrollmentApi, lessonApi } from '../../api/services.js';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ENROLLMENT_STATUS } from '../../constants/index.js';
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
  const [saving, setSaving] = useState(false);

  const course = useFetch(() => courseApi.get(courseId), [courseId]);
  const lessons = useFetch(() => lessonApi.list(courseId), [courseId]);
  const enrollment = useFetch(() => (isAdmin ? Promise.resolve([]) : enrollmentApi.mine()), [courseId, isAdmin]);

  useEffect(() => {
    if (lessons.data?.length && !activeId) setActiveId(lessons.data[0]._id);
  }, [lessons.data, activeId]);

  useEffect(() => {
    const mine = enrollment.data?.find?.((e) => e.course._id === courseId);
    if (mine) setCompleted(mine.completedLessons);
  }, [enrollment.data, courseId]);

  if (lessons.loading || course.loading) return <Loader />;
  if (lessons.error) {
    return (
      <div className="space-y-4">
        <ErrorMessage message={lessons.error} />
        <Link to={`/courses/${courseId}`} className="btn-primary">Go to course page</Link>
      </div>
    );
  }

  const list = lessons.data;
  const active = list.find((l) => l._id === activeId);
  const doneCount = completed.filter((id) => list.some((l) => l._id === id)).length;
  const progress = list.length ? Math.round((doneCount / list.length) * 100) : 0;

  const markComplete = async () => {
    setSaving(true);
    try {
      const res = await lessonApi.complete(courseId, active._id);
      setCompleted(res.completedLessons);
      toast.success(res.status === ENROLLMENT_STATUS.COMPLETED ? '🎉 Course completed!' : 'Lesson marked as completed');
      const next = list[list.findIndex((l) => l._id === active._id) + 1];
      if (next) setActiveId(next._id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{course.data?.title}</h1>
        {course.data?.hasQuiz && <Link to={`/learn/${courseId}/quiz`} className="btn-primary">📝 Take quiz</Link>}
      </div>
      {!isAdmin && <ProgressBar value={progress} />}

      <div className="grid gap-5 md:grid-cols-4">
        <LessonSidebar lessons={list} activeId={activeId} completedIds={completed} onSelect={setActiveId} />
        <LessonContent
          lesson={active}
          done={active ? completed.includes(active._id) : false}
          canComplete={!isAdmin}
          saving={saving}
          onComplete={markComplete}
        />
      </div>
    </div>
  );
}
