import { useSearchParams } from 'react-router-dom';
import { POSTS } from '../../api/graphql/index.js';
import PostComposer from '../../components/post/PostComposer.jsx';
import PostFeed from '../../components/post/PostFeed.jsx';
import TrendingTags from '../../components/post/TrendingTags.jsx';

/** Community board: every post (optionally filtered with `?tag=`), newest first, with a composer. */
export default function CommunityPage() {
  const [params, setParams] = useSearchParams();
  const tag = params.get('tag') || undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Community</h1>
        <p className="text-slate-600">Ask questions, share ideas and learn together.</p>
      </div>
      <PostComposer />
      <TrendingTags />
      {tag && (
        <button onClick={() => setParams({})} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700" title="Clear filter">
          #{tag} ✕
        </button>
      )}
      {/* The key resets paging to page 1 whenever the tag changes. */}
      <PostFeed key={tag} query={POSTS} field="posts" variables={{ tag }}
        emptyText={tag ? `No posts tagged #${tag} yet.` : 'No posts yet. Be the first to start a discussion!'} />
    </div>
  );
}
