import CommentItem from './CommentItem.jsx';

/** Comments of a post. @param {{comments: object[]}} props */
export default function CommentList({ comments }) {
  if (comments.length === 0) return <p className="text-slate-500">No comments yet. Start the conversation!</p>;
  return (
    <ul className="card divide-y divide-slate-100 py-2">
      {comments.map((c) => <CommentItem key={c.id} comment={c} />)}
    </ul>
  );
}
