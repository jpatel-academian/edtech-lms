import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { courseApi, lessonApi } from '../../api/services.js';
import useFetch from '../../hooks/useFetch.js';
import useForm from '../../hooks/useForm.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { hasErrors, validateLesson } from '../../utils/validators.js';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import LessonForm from '../../components/admin/LessonForm.jsx';
import LessonList from '../../components/admin/LessonList.jsx';

const EMPTY = { title: '', content: '', videoUrl: '' };

/** Admin lesson manager: list + add/edit form for one course. */
export default function ManageLessonsPage() {
  const { courseId } = useParams();
  const course = useFetch(() => courseApi.get(courseId), [courseId]);
  const lessons = useFetch(() => lessonApi.list(courseId), [courseId]);
  const { values, errors, setValues, setErrors, handleChange, reset } = useForm(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => { reset(); setEditingId(null); };

  const startEdit = (l) => {
    setEditingId(l._id);
    setValues({ title: l.title, content: l.content, videoUrl: l.videoUrl || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateLesson(values);
    setErrors(v);
    if (hasErrors(v)) return;
    setSaving(true);
    try {
      if (editingId) await lessonApi.update(courseId, editingId, values);
      else await lessonApi.create(courseId, values);
      toast.success(editingId ? 'Lesson updated' : 'Lesson added');
      resetForm();
      lessons.reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (l) => {
    if (!window.confirm(`Delete lesson "${l.title}"?`)) return;
    try {
      await lessonApi.remove(courseId, l._id);
      toast.success('Lesson deleted');
      if (editingId === l._id) resetForm();
      lessons.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (course.loading || lessons.loading) return <Loader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/courses" className="text-sm text-brand-700 underline">← All courses</Link>
          <h1 className="text-2xl font-bold">Lessons: {course.data?.title}</h1>
        </div>
        <Link to={`/admin/courses/${courseId}/quiz`} className="btn-outline">Manage quiz</Link>
      </div>
      <ErrorMessage message={course.error || lessons.error} />

      <LessonForm values={values} errors={errors} editing={Boolean(editingId)} saving={saving}
        onChange={handleChange} onSubmit={onSubmit} onCancel={resetForm} />
      <LessonList lessons={lessons.data || []} onEdit={startEdit} onDelete={remove} />
    </div>
  );
}
