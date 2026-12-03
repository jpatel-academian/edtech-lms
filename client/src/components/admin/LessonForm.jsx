import FormField from '../common/FormField.jsx';

/**
 * Add / edit lesson form (controlled by the parent).
 * @param {{values:object, errors:object, editing:boolean, saving:boolean,
 *   onChange:Function, onSubmit:Function, onCancel:Function}} props
 */
export default function LessonForm({ values, errors, editing, saving, onChange, onSubmit, onCancel }) {
  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-4">
      <h2 className="font-semibold">{editing ? 'Edit lesson' : 'Add lesson'}</h2>
      <FormField label="Title" name="title" value={values.title} onChange={onChange} error={errors.title} />
      <FormField label="Video URL (optional)" name="videoUrl" value={values.videoUrl} onChange={onChange} />
      <FormField label="Content" name="content" as="textarea" rows="5" value={values.content} onChange={onChange} error={errors.content} />
      <div className="flex gap-3">
        <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update' : 'Add lesson'}</button>
        {editing && <button type="button" className="btn-outline" onClick={onCancel}>Cancel edit</button>}
      </div>
    </form>
  );
}
