import { Link } from 'react-router-dom';
import RoleBadge from './RoleBadge.jsx';

/** Author name linking to their profile, with a role pill. @param {{user: {id: string, name: string, role: string}}} props */
export default function UserLink({ user }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Link to={`/users/${user.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">{user.name}</Link>
      <RoleBadge role={user.role} />
    </span>
  );
}
