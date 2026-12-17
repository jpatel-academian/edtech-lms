import { Link } from 'react-router-dom';
import { DELETE_POST } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useMutate from '../../hooks/useMutate.js';
import { formatDate } from '../../utils/format.js';
import Badge from '../common/Badge.jsx';
import UserLink from '../user/UserLink.jsx';
import LikeButton from './LikeButton.jsx';
import RichText from './RichText.jsx';

/**
 * A discussion post. In `detail` mode the body is shown in full.
 * @param {{post: object, detail?: boolean, onDeleted?: () => void}} props
 */
export default function PostCard({ post, detail = false, onDeleted }) {
  const { user, isAdmin } = useAuth();
  const [remove, deleting] = useMutate(DELETE_POST, {
    update: (cache) => {
      cache.evict({ id: cache.identify({ __typename: 'Post', id: post.id }) });
      cache.gc();
    },
    refetchQueries: ['Posts', 'Feed'],
  });
  const canDelete = isAdmin || user?.id === post.author.id;

  const handleDelete = async () => {
    if (!window.confirm('Delete this post and its comments?')) return;
    if (await remove({ id: post.id }, { success: 'Post deleted' })) onDeleted?.();
  };

  return (
    <article className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <UserLink user={post.author} />
        <span className="text-slate-400">{formatDate(post.createdAt)}</span>
      </div>
      {post.course && (
        <Link to={`/courses/${post.course.id}/discussion`}><Badge>{post.course.title}</Badge></Link>
      )}
      <h2 className="text-lg font-semibold">
        {detail ? <RichText text={post.title} mentions={post.mentions} /> : <Link to={`/posts/${post.id}`} className="hover:text-brand-700">{post.title}</Link>}
      </h2>
      <p className={`whitespace-pre-line text-slate-700 ${detail ? '' : 'line-clamp-3'}`}>
        <RichText text={post.body} mentions={post.mentions} />
      </p>
      <div className="flex items-center gap-5 border-t border-slate-100 pt-3">
        <LikeButton post={post} />
        <Link to={`/posts/${post.id}`} className="text-sm text-slate-500 hover:text-brand-700">💬 {post.commentsCount}</Link>
        {canDelete && (
          <button onClick={handleDelete} disabled={deleting} className="ml-auto text-sm text-red-600 underline">Delete</button>
        )}
      </div>
    </article>
  );
}
