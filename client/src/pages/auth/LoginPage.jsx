import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import useForm from '../../hooks/useForm.js';
import { homeForRole } from '../../constants/index.js';
import { getErrorMessage } from '../../utils/errors.js';
import { hasErrors, validateLogin } from '../../utils/validators.js';
import FormField from '../../components/common/FormField.jsx';

/** Login form with client-side validation and API error display. */
export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { values, errors, setErrors, handleChange } = useForm({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const v = validateLogin(values);
    setErrors(v);
    if (hasErrors(v)) return;
    setLoading(true);
    try {
      const u = await login(values);
      toast.success(`Welcome back, ${u.name}!`);
      navigate(location.state?.from?.pathname || homeForRole(u.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={onSubmit} noValidate className="card space-y-4">
        <h1 className="text-2xl font-bold">Login</h1>
        <FormField label="Email" name="email" type="email" value={values.email} onChange={handleChange} error={errors.email} />
        <FormField label="Password" name="password" type="password" value={values.password} onChange={handleChange} error={errors.password} />
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Signing in...' : 'Login'}</button>
        <p className="text-center text-sm text-slate-600">
          New here? <Link to="/register" className="font-medium text-brand-700">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
