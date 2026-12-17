import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { FOLLOWERS, FOLLOWING, PROFILE } from '../../api/graphql/index.js';
import QueryResult from '../../components/common/QueryResult.jsx';
import UserList from '../../components/user/UserList.jsx';

const QUERIES = { followers: FOLLOWERS, following: FOLLOWING };

/**
 * Followers or following list of a user.
 * @param {{type: 'followers'|'following'}} props
 */
export default function FollowListPage({ type }) {
  const { userId } = useParams();
  const profile = useQuery(PROFILE, { variables: { id: userId } });

  return (
    <QueryResult query={profile}>
      {({ user }) => (
        <div className="space-y-5">
          <div>
            <Link to={`/users/${userId}`} className="text-sm text-brand-700 underline">← {user.name}</Link>
            <h1 className="text-2xl font-bold capitalize">{type}</h1>
          </div>
          <UserList key={type + userId} query={QUERIES[type]} field={type} variables={{ userId }} emptyText={`No ${type} yet.`} />
        </div>
      )}
    </QueryResult>
  );
}
