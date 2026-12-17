import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FEED, MENTIONS } from '../../api/graphql/index.js';
import PostFeed from '../../components/post/PostFeed.jsx';

const TABS = {
  feed: {
    label: 'Feed', query: FEED, field: 'feed', hint: 'Latest posts from learners you follow.',
    empty: <>Nothing here yet. <Link to="/people" className="text-brand-700 underline">Find people to follow</Link>.</>,
  },
  mentions: {
    label: 'Mentions', query: MENTIONS, field: 'mentions', hint: 'Posts where someone mentioned you with @username.',
    empty: 'Nobody has mentioned you yet.',
  },
};

/** Your feed, plus the posts that mention you. */
export default function FeedPage() {
  const [tab, setTab] = useState('feed');
  const current = TABS[tab];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Your feed</h1>
        <p className="text-slate-600">{current.hint}</p>
      </div>
      <div className="flex gap-2">
        {Object.entries(TABS).map(([key, t]) => (
          <button key={key} onClick={() => setTab(key)} className={tab === key ? 'btn-primary' : 'btn-outline'}>{t.label}</button>
        ))}
      </div>
      <PostFeed key={tab} query={current.query} field={current.field} emptyText={current.empty} />
    </div>
  );
}
