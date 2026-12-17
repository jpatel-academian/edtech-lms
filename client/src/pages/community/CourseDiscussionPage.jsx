import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { COURSE, POSTS } from '../../api/graphql/index.js';
import useEnrollment from '../../hooks/useEnrollment.js';
import QueryResult from '../../components/common/QueryResult.jsx';
import PostComposer from '../../components/post/PostComposer.jsx';
import PostFeed from '../../components/post/PostFeed.jsx';

/** Discussion board of one course. Posting requires being enrolled (or admin). */
export default function CourseDiscussionPage() {
  const { courseId } = useParams();
  const course = useQuery(COURSE, { variables: { id: courseId } });
  const { canAccess } = useEnrollment(courseId);

  return (
    <QueryResult query={course}>
      {({ course: c }) => (
        <div className="mx-auto max-w-3xl space-y-6">
          <div>
            <Link to={`/courses/${courseId}`} className="text-sm text-brand-700 underline">← {c.title}</Link>
            <h1 className="text-2xl font-bold">Discussion</h1>
          </div>
          {canAccess ? (
            <PostComposer courseId={courseId} />
          ) : (
            <p className="card text-sm text-slate-600">Enroll in this course to join the discussion.</p>
          )}
          <PostFeed query={POSTS} field="posts" variables={{ courseId }} emptyText="No posts for this course yet." />
        </div>
      )}
    </QueryResult>
  );
}
