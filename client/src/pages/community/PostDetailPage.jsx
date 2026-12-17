import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { COMMENTS, POST } from '../../api/graphql/index.js';
import QueryResult from '../../components/common/QueryResult.jsx';
import CommentForm from '../../components/post/CommentForm.jsx';
import CommentList from '../../components/post/CommentList.jsx';
import PostCard from '../../components/post/PostCard.jsx';

/** One post with its comments. */
export default function PostDetailPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const post = useQuery(POST, { variables: { id: postId } });
  const comments = useQuery(COMMENTS, { variables: { postId } });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <QueryResult query={post}>
        {(data) => <PostCard post={data.post} detail onDeleted={() => navigate('/community')} />}
      </QueryResult>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Comments</h2>
        <QueryResult query={comments}>{(data) => <CommentList comments={data.comments} />}</QueryResult>
        <CommentForm postId={postId} />
      </section>
    </div>
  );
}
