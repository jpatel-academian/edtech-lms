import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import toast from 'react-hot-toast';
import { COURSE, CREATE_COURSE, UPDATE_COURSE } from '../../api/graphql/index.js';
import useForm from '../../hooks/useForm.js';
import useMutate from '../../hooks/useMutate.js';
import { COURSE_LEVELS } from '../../constants/index.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { hasErrors, validateCourse } from '../../utils/validators.js';
import FormField from '../../components/common/FormField.jsx';
import Loader from '../../components/common/Loader.jsx';

const EMPTY = { title: '', description: '', category: '', level: COURSE_LEVELS[0] };

/** Create / edit course form (admin). */
export default function CourseFormPage() {
  const { courseId } = useParams();
  const isEdit = Boolean(courseId);
  const navigate = useNavigate();
  const { values, errors, setValues, setErrors, handleChange } = useForm(EMPTY);
  const course = useQuery(COURSE, { variables: { id: courseId }, skip: !isEdit, fetchPolicy: 'network-only' });
  const [save, saving] = useMutate(isEdit ? UPDATE_COURSE : CREATE_COURSE);

  useEffect(() => {
    const c = course.data?.course;
    if (c) setValues({ title: c.title, description: c.description, category: c.category, level: c.level });
  }, [course.data, setValues]);

  useEffect(() => {
    if (!course.error) return;
    toast.error(getErrorMessage(course.error));
    navigate('/admin/courses');
  }, [course.error, navigate]);

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateCourse(values);
    setErrors(v);
    if (hasErrors(v)) return;
    const variables = isEdit ? { id: courseId, input: values } : { input: values };
    const data = await save(variables, {
      success: isEdit ? 'Course updated' : 'Course created',
      onError: (err) => setErrors(getFieldErrors(err)),
    });
    if (data) navigate('/admin/courses');
  };

  if (isEdit && !course.data) return <Loader />;

  return (
    <form onSubmit={onSubmit} noValidate className="card mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? 'Edit course' : 'Add course'}</h1>
      <FormField label="Title" name="title" value={values.title} onChange={handleChange} error={errors.title} />
      <FormField label="Category" name="category" value={values.category} onChange={handleChange} error={errors.category} />
      <FormField label="Level" name="level" as="select" value={values.level} onChange={handleChange}>
        {COURSE_LEVELS.map((l) => <option key={l}>{l}</option>)}
      </FormField>
      <FormField label="Description" name="description" as="textarea" rows="5" value={values.description} onChange={handleChange} error={errors.description} />
      <div className="flex gap-3">
        <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        <button type="button" className="btn-outline" onClick={() => navigate('/admin/courses')}>Cancel</button>
      </div>
    </form>
  );
}
