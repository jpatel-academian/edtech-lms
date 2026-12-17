import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/format.js';
import Avatar from './Avatar.jsx';
import FollowButton from './FollowButton.jsx';
import RoleBadge from './RoleBadge.jsx';

/** Profile summary: identity, bio, counters and follow button. @param {{user: object}} props */
export default function ProfileHeader({ user }) {
  return (
    <div className="card flex flex-wrap items-start gap-4">
      <Avatar name={user.name} size="lg" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{user.name}</h1>
          <RoleBadge role={user.role} />
        </div>
        <p className="text-sm text-slate-500">@{user.username}</p>
        {user.email && <p className="text-sm text-slate-500">{user.email}</p>}
        <p className="text-slate-700">{user.bio || 'No bio yet.'}</p>
        <div className="flex flex-wrap gap-4 text-sm text-slate-600">
          <Link to={`/users/${user.id}/followers`} className="hover:underline"><b>{user.followersCount}</b> followers</Link>
          <Link to={`/users/${user.id}/following`} className="hover:underline"><b>{user.followingCount}</b> following</Link>
          <span><b>{user.postsCount}</b> posts</span>
          {user.createdAt && <span className="text-slate-400">Joined {formatDate(user.createdAt)}</span>}
        </div>
      </div>
      <FollowButton user={user} />
    </div>
  );
}
