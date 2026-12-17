import { ADD_COMMENT } from '../../api/graphql/index.js';
import useForm from '../../hooks/useForm.js';
import useMutate from '../../hooks/useMutate.js';
import { getFieldErrors } from '../../utils/errors.js';
import { hasErrors, validateComment } from '../../utils/validators.js';
import FormField from '../common/FormField.jsx';

/**
 * Add-a-comment form; with `parentId` it posts a reply (and can be dismissed with `onDone`).
 * @param {{postId: string, parentId?: string, onDone?: () => void}} props
 */
export default function CommentForm({ postId, parentId, onDone }) {
  const { values, errors, setErrors, handleChange, reset } = useForm({ body: '' });
  const [add, saving] = useMutate(ADD_COMMENT, {
    refetchQueries: ['Comments', 'Post'], // new comments change the tree order and the post's counter
  });

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateComment(values);
    setErrors(v);
    if (hasErrors(v)) return;
    const data = await add({ postId, parentId, body: values.body }, { onError: (err) => setErrors(getFieldErrors(err)) });
    if (!data) return;
    reset();
    onDone?.();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-3">
      <FormField label={parentId ? 'Your reply' : 'Add a comment'} name="body" as="textarea" rows="2" value={values.body} onChange={handleChange} error={errors.body} />
      <p className="text-xs text-slate-400">Use #tags and @username.</p>
      <div className="flex gap-3">
        <button className="btn-primary" disabled={saving}>{saving ? 'Posting...' : parentId ? 'Reply' : 'Comment'}</button>
        {onDone && <button type="button" className="btn-outline" onClick={onDone}>Cancel</button>}
      </div>
    </form>
  );
}
