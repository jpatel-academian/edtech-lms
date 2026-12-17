import { useState } from 'react';
import { UPDATE_PROFILE } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useForm from '../../hooks/useForm.js';
import useMutate from '../../hooks/useMutate.js';
import { getFieldErrors } from '../../utils/errors.js';
import { hasErrors, validateProfile } from '../../utils/validators.js';
import FormField from '../common/FormField.jsx';

/** "Edit profile" toggle + form for your own name, username and bio. @param {{user: {name: string, username: string, bio?: string}}} props */
export default function ProfileEditForm({ user }) {
  const { updateUser } = useAuth();
  const [open, setOpen] = useState(false);
  const { values, errors, setErrors, handleChange } = useForm({ name: user.name, username: user.username, bio: user.bio || '' });
  const [save, saving] = useMutate(UPDATE_PROFILE);

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateProfile(values);
    setErrors(v);
    if (hasErrors(v)) return;
    const data = await save({ input: { ...values, username: values.username.trim().toLowerCase() } }, { success: 'Profile updated', onError: (err) => setErrors(getFieldErrors(err)) });
    if (!data) return;
    updateUser({ name: data.updateProfile.name, username: data.updateProfile.username });
    setOpen(false);
  };

  if (!open) return <button className="btn-outline" onClick={() => setOpen(true)}>Edit profile</button>;

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-4">
      <FormField label="Name" name="name" value={values.name} onChange={handleChange} error={errors.name} />
      <FormField label="Username" name="username" value={values.username} onChange={handleChange} error={errors.username} />
      <FormField label="Bio" name="bio" as="textarea" rows="3" value={values.bio} onChange={handleChange} error={errors.bio} />
      <div className="flex gap-3">
        <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        <button type="button" className="btn-outline" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
