import { CREATE_POST } from '../../api/graphql/index.js';
import useForm from '../../hooks/useForm.js';
import useMutate from '../../hooks/useMutate.js';
import useTaggableCourses from '../../hooks/useTaggableCourses.js';
import { getFieldErrors } from '../../utils/errors.js';
import { hasErrors, validatePost } from '../../utils/validators.js';
import FormField from '../common/FormField.jsx';

/**
 * New post form. Pass `courseId` to lock the post to a course; otherwise the author may pick one.
 * @param {{courseId?: string}} props
 */
export default function PostComposer({ courseId }) {
  const courses = useTaggableCourses();
  const { values, errors, setErrors, handleChange, reset } = useForm({ title: '', body: '', courseId: courseId || '' });
  const [create, saving] = useMutate(CREATE_POST, { refetchQueries: ['Posts', 'Feed'] });

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validatePost(values);
    setErrors(v);
    if (hasErrors(v)) return;
    const input = { title: values.title, body: values.body, courseId: values.courseId || undefined };
    const data = await create({ input }, { success: 'Post published', onError: (err) => setErrors(getFieldErrors(err)) });
    if (data) reset();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-4">
      <FormField label="Title" name="title" value={values.title} onChange={handleChange} error={errors.title} />
      <FormField label="Share your thoughts" name="body" as="textarea" rows="3" value={values.body} onChange={handleChange} error={errors.body} />
      <p className="-mt-2 text-xs text-slate-400">Use #tags and @username.</p>
      {!courseId && (
        <FormField label="Course (optional)" name="courseId" as="select" value={values.courseId} onChange={handleChange}>
          <option value="">General discussion</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </FormField>
      )}
      <button className="btn-primary" disabled={saving}>{saving ? 'Posting...' : 'Post'}</button>
    </form>
  );
}
