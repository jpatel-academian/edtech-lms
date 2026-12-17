import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const linkCls = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-brand-700'}`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="text-lg font-bold text-brand-700">🎓 EduConnect</Link>
        <nav className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={linkCls}>Courses</NavLink>
          {user && !isAdmin && (
            <>
              <NavLink to="/dashboard" className={linkCls}>Dashboard</NavLink>
              <NavLink to="/my-courses" className={linkCls}>My Courses</NavLink>
            </>
          )}
          {user && (
            <>
              <NavLink to="/community" className={linkCls}>Community</NavLink>
              <NavLink to="/feed" className={linkCls}>Feed</NavLink>
              <NavLink to="/people" className={linkCls}>People</NavLink>
            </>
          )}
          {isAdmin && <NavLink to="/admin/courses" className={linkCls}>Manage Courses</NavLink>}
          {user ? (
            <>
              <Link to={`/users/${user.id}`} className="ml-2 hidden text-sm text-slate-500 hover:text-brand-700 sm:inline">
                {user.name} <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs capitalize">{user.role}</span>
              </Link>
              <button onClick={handleLogout} className="btn-outline ml-2">Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkCls}>Login</NavLink>
              <Link to="/register" className="btn-primary ml-1">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
