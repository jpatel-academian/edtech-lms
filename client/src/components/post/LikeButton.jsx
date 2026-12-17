import { TOGGLE_LIKE } from '../../api/graphql/index.js';
import useMutate from '../../hooks/useMutate.js';

/**
 * Like toggle with an optimistic update: the heart and counter change instantly.
 * @param {{post: {id: string, likedByMe: boolean, likesCount: number}}} props
 */
export default function LikeButton({ post }) {
  const [toggle, saving] = useMutate(TOGGLE_LIKE, {
    optimisticResponse: {
      toggleLike: { __typename: 'LikeResult', liked: !post.likedByMe, likesCount: post.likesCount + (post.likedByMe ? -1 : 1) },
    },
    update(cache, { data: { toggleLike } }) {
      cache.modify({
        id: cache.identify({ __typename: 'Post', id: post.id }),
        fields: { likedByMe: () => toggleLike.liked, likesCount: () => toggleLike.likesCount },
      });
    },
  });

  return (
    <button
      onClick={() => toggle({ postId: post.id })}
      disabled={saving}
      aria-pressed={post.likedByMe}
      className={`inline-flex items-center gap-1 text-sm ${post.likedByMe ? 'text-red-600' : 'text-slate-500 hover:text-red-600'}`}
    >
      {post.likedByMe ? '❤️' : '🤍'} {post.likesCount}
    </button>
  );
}
