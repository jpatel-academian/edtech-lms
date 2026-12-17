import { useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { POSTS, PROFILE } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import QueryResult from '../../components/common/QueryResult.jsx';
import PostFeed from '../../components/post/PostFeed.jsx';
import ProfileEditForm from '../../components/user/ProfileEditForm.jsx';
import ProfileHeader from '../../components/user/ProfileHeader.jsx';

/** A learner's profile: details, follow button and their posts. */
export default function ProfilePage() {
  const { userId } = useParams();
  const { user: me } = useAuth();
  const profile = useQuery(PROFILE, { variables: { id: userId } });

  return (
    <QueryResult query={profile}>
      {({ user }) => (
        <div className="mx-auto max-w-3xl space-y-6">
          <ProfileHeader user={user} />
          {me.id === user.id && <ProfileEditForm key={user.id} user={user} />}
          <h2 className="text-lg font-semibold">Posts</h2>
          <PostFeed key={userId} query={POSTS} field="posts" variables={{ authorId: userId }} emptyText="No posts yet." />
        </div>
      )}
    </QueryResult>
  );
}
