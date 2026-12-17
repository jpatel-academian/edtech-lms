import { useState } from 'react';
import { USERS } from '../../api/graphql/index.js';
import useDebounce from '../../hooks/useDebounce.js';
import SuggestedUsers from '../../components/user/SuggestedUsers.jsx';
import UserList from '../../components/user/UserList.jsx';

/** Discover learners and follow them. */
export default function PeoplePage() {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">People</h1>
        <p className="text-slate-600">Find learners to follow and see what they share.</p>
      </div>
      <SuggestedUsers />
      <input className="input max-w-sm" placeholder="Search by name or @username..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <UserList key={debounced} query={USERS} field="users" variables={{ search: debounced || undefined }} emptyText="No learners found." />
    </div>
  );
}
