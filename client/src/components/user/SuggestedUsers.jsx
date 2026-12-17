import { useQuery } from '@apollo/client/react';
import { SUGGESTED_USERS } from '../../api/graphql/index.js';
import UserCard from './UserCard.jsx';

const mutualText = (n) => (n > 0 ? `${n} mutual connection${n === 1 ? '' : 's'}` : undefined);

/** "People you may know": friends of friends first, then newest learners. */
export default function SuggestedUsers() {
  const { data } = useQuery(SUGGESTED_USERS, { variables: { limit: 4 } });
  const suggestions = data?.suggestedUsers ?? [];
  if (suggestions.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">People you may know</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {suggestions.map((s) => <UserCard key={s.user.id} user={s.user} note={mutualText(s.mutualCount)} />)}
      </div>
    </section>
  );
}
