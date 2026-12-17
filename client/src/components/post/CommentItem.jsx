import { useState } from 'react';
import { DELETE_COMMENT } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useMutate from '../../hooks/useMutate.js';
import { formatDate } from '../../utils/format.js';
import UserLink from '../user/UserLink.jsx';
import CommentForm from './CommentForm.jsx';
import RichText from './RichText.jsx';

const MAX_REPLY_DEPTH = 3; // the server allows 4 levels (depth 0..3)
const MAX_INDENT = 4; // visual indent steps

/** One comment in the thread; replies are indented by `depth`. @param {{comment: object}} props */
export default function CommentItem({ comment }) {
  const { user, isAdmin } = useAuth();
  const [replying, setReplying] = useState(false);
  // Deleting removes the replies too, so refetch the thread and the post's counter.
  const [remove, deleting] = useMutate(DELETE_COMMENT, { refetchQueries: ['Comments', 'Post'] });
  const canDelete = isAdmin || user?.id === comment.author.id;

  return (
    <li className="space-y-1 py-3" style={{ paddingLeft: `${Math.min(comment.depth, MAX_INDENT) * 1.5}rem` }}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <UserLink user={comment.author} />
        <span className="text-slate-400">{formatDate(comment.createdAt)}</span>
      </div>
      <p className="whitespace-pre-line text-slate-700"><RichText text={comment.body} mentions={comment.mentions} /></p>
      <div className="flex gap-3 text-xs">
        {comment.depth < MAX_REPLY_DEPTH && (
          <button onClick={() => setReplying((r) => !r)} className="text-brand-700 underline">Reply</button>
        )}
        {canDelete && (
          <button onClick={() => remove({ id: comment.id })} disabled={deleting} className="text-red-600 underline">Delete</button>
        )}
      </div>
      {replying && <CommentForm postId={comment.postId} parentId={comment.id} onDone={() => setReplying(false)} />}
    </li>
  );
}
