import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { courseApi } from '../../api/services.js';
import useForm from '../../hooks/useForm.js';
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
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    courseApi.get(courseId)
      .then((c) => setValues({ title: c.title, description: c.description, category: c.category, level: c.level }))
      .catch((e) => { toast.error(getErrorMessage(e)); navigate('/admin/courses'); })
      .finally(() => setLoading(false));
  }, [courseId, isEdit, navigate, setValues]);

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateCourse(values);
    setErrors(v);
    if (hasErrors(v)) return;
    setSaving(true);
    try {
      if (isEdit) await courseApi.update(courseId, values);
      else await courseApi.create(values);
      toast.success(isEdit ? 'Course updated' : 'Course created');
      navigate('/admin/courses');
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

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
