import Avatar from './Avatar.jsx';
import FollowButton from './FollowButton.jsx';
import UserLink from './UserLink.jsx';

/** Compact learner card with a follow button. @param {{user: object, note?: string}} props `note` is an extra small line. */
export default function UserCard({ user, note }) {
  return (
    <div className="card flex items-start gap-3">
      <Avatar name={user.name} />
      <div className="min-w-0 flex-1 space-y-1">
        <UserLink user={user} />
        <p className="text-xs text-slate-400">@{user.username}</p>
        {user.bio && <p className="line-clamp-2 text-sm text-slate-600">{user.bio}</p>}
        <p className="text-xs text-slate-500">{user.followersCount} followers{note && ` · ${note}`}</p>
      </div>
      <FollowButton user={user} />
    </div>
  );
}
