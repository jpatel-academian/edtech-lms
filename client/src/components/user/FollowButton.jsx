import { TOGGLE_FOLLOW } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useMutate from '../../hooks/useMutate.js';

/**
 * Follow / unfollow toggle with an optimistic update. Hidden on your own profile.
 * @param {{user: {id: string, isFollowing: boolean, followersCount: number}}} props
 */
export default function FollowButton({ user }) {
  const { user: me } = useAuth();
  const [toggle, saving] = useMutate(TOGGLE_FOLLOW, {
    optimisticResponse: {
      toggleFollow: {
        __typename: 'FollowResult',
        following: !user.isFollowing,
        followersCount: user.followersCount + (user.isFollowing ? -1 : 1),
      },
    },
    update(cache, { data: { toggleFollow } }) {
      cache.modify({
        id: cache.identify({ __typename: 'User', id: user.id }),
        fields: { isFollowing: () => toggleFollow.following, followersCount: () => toggleFollow.followersCount },
      });
      const delta = toggleFollow.following === user.isFollowing ? 0 : toggleFollow.following ? 1 : -1;
      cache.modify({
        id: cache.identify({ __typename: 'User', id: me.id }),
        fields: { followingCount: (n) => n + delta },
      });
    },
  });

  if (!me || me.id === user.id) return null;
  return (
    <button onClick={() => toggle({ userId: user.id })} disabled={saving} className={user.isFollowing ? 'btn-outline' : 'btn-primary'}>
      {user.isFollowing ? 'Following' : 'Follow'}
    </button>
  );
}
