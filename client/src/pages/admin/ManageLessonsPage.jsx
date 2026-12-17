import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { COURSE, CREATE_LESSON, DELETE_LESSON, LESSONS, UPDATE_LESSON } from '../../api/graphql/index.js';
import useForm from '../../hooks/useForm.js';
import useMutate from '../../hooks/useMutate.js';
import { getFieldErrors } from '../../utils/errors.js';
import { hasErrors, validateLesson } from '../../utils/validators.js';
import QueryResult from '../../components/common/QueryResult.jsx';
import LessonForm from '../../components/admin/LessonForm.jsx';
import LessonList from '../../components/admin/LessonList.jsx';

const EMPTY = { title: '', content: '', videoUrl: '' };
const REFETCH = { refetchQueries: ['Lessons'] };

/** Admin lesson manager: list + add/edit form for one course. */
export default function ManageLessonsPage() {
  const { courseId } = useParams();
  const course = useQuery(COURSE, { variables: { id: courseId } });
  const lessons = useQuery(LESSONS, { variables: { courseId } });
  const [createLesson, creating] = useMutate(CREATE_LESSON, REFETCH);
  const [updateLesson, updating] = useMutate(UPDATE_LESSON, REFETCH);
  const [deleteLesson] = useMutate(DELETE_LESSON, REFETCH);
  const { values, errors, setValues, setErrors, handleChange, reset } = useForm(EMPTY);
  const [editingId, setEditingId] = useState(null);

  const resetForm = () => { reset(); setEditingId(null); };

  const startEdit = (l) => {
    setEditingId(l.id);
    setValues({ title: l.title, content: l.content, videoUrl: l.videoUrl || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateLesson(values);
    setErrors(v);
    if (hasErrors(v)) return;
    const onError = (err) => setErrors(getFieldErrors(err));
    const data = editingId
      ? await updateLesson({ courseId, lessonId: editingId, input: values }, { success: 'Lesson updated', onError })
      : await createLesson({ courseId, input: values }, { success: 'Lesson added', onError });
    if (data) resetForm();
  };

  const remove = async (l) => {
    if (!window.confirm(`Delete lesson "${l.title}"?`)) return;
    const data = await deleteLesson({ courseId, lessonId: l.id }, { success: 'Lesson deleted' });
    if (data && editingId === l.id) resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/courses" className="text-sm text-brand-700 underline">← All courses</Link>
          <h1 className="text-2xl font-bold">Lessons: {course.data?.course.title}</h1>
        </div>
        <Link to={`/admin/courses/${courseId}/quiz`} className="btn-outline">Manage quiz</Link>
      </div>

      <LessonForm values={values} errors={errors} editing={Boolean(editingId)} saving={creating || updating}
        onChange={handleChange} onSubmit={onSubmit} onCancel={resetForm} />
      <QueryResult query={lessons}>
        {(data) => <LessonList lessons={data.lessons} onEdit={startEdit} onDelete={remove} />}
      </QueryResult>
    </div>
  );
}
