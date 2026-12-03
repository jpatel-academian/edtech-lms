import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import useForm from '../../hooks/useForm.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { hasErrors, validateRegister } from '../../utils/validators.js';
import FormField from '../../components/common/FormField.jsx';

/** Student registration form. */
export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const { values, errors, setErrors, handleChange } = useForm({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateRegister(values);
    setErrors(v);
    if (hasErrors(v)) return;
    setLoading(true);
    try {
      await register({ name: values.name, email: values.email, password: values.password });
      toast.success('Account created!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={onSubmit} noValidate className="card space-y-4">
        <h1 className="text-2xl font-bold">Create account</h1>
        <FormField label="Full name" name="name" value={values.name} onChange={handleChange} error={errors.name} />
        <FormField label="Email" name="email" type="email" value={values.email} onChange={handleChange} error={errors.email} />
        <FormField label="Password" name="password" type="password" value={values.password} onChange={handleChange} error={errors.password} />
        <FormField label="Confirm password" name="confirm" type="password" value={values.confirm} onChange={handleChange} error={errors.confirm} />
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating...' : 'Sign up'}</button>
        <p className="text-center text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-medium text-brand-700">Login</Link>
        </p>
      </form>
    </div>
  );
}
