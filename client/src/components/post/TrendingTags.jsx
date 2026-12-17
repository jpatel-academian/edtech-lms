import { Link } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { TRENDING_TAGS } from '../../api/graphql/index.js';

/** Most used hashtags of the week; each links to the filtered community board. */
export default function TrendingTags() {
  const { data } = useQuery(TRENDING_TAGS, { variables: { limit: 8 } });
  const tags = data?.trendingTags ?? [];
  if (tags.length === 0) return null;
  return (
    <div className="card space-y-2">
      <h2 className="text-sm font-semibold text-slate-700">Trending this week</h2>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <Link key={t.tag} to={`/community?tag=${t.tag}`}
            className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700 hover:bg-brand-100">
            #{t.tag} <span className="text-slate-400">{t.postsCount}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
