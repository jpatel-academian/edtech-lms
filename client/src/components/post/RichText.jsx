import { Link } from 'react-router-dom';

// A tag/mention must start a word, so "C#" and e-mail addresses stay plain text (same rule as the server).
const TOKEN = /(^|[^\p{L}\p{N}_])([#@])([\p{L}\p{N}_]+)/gu;

/** Split text into plain strings and `{ kind, name }` tokens. */
const tokenize = (text) => {
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const start = m.index + m[1].length;
    if (start > last) parts.push(text.slice(last, start));
    parts.push({ kind: m[2], name: m[3], raw: m[2] + m[3] });
    last = start + m[2].length + m[3].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
};

/**
 * Text with `#tags` linking to the community filter and `@username`s linking to profiles.
 * A mention only becomes a link when that user is in `mentions` (the server decides who was mentioned).
 * @param {{text: string, mentions?: {id: string, username: string}[], className?: string}} props
 */
export default function RichText({ text, mentions = [], className }) {
  const linkClass = 'text-brand-700 hover:underline';
  return (
    <span className={className}>
      {tokenize(text).map((part, i) => {
        if (typeof part === 'string') return part;
        if (part.kind === '#') return <Link key={i} to={`/community?tag=${part.name.toLowerCase()}`} className={linkClass}>{part.raw}</Link>;
        const user = mentions.find((u) => u.username === part.name.toLowerCase());
        return user ? <Link key={i} to={`/users/${user.id}`} className={linkClass}>{part.raw}</Link> : part.raw;
      })}
    </span>
  );
}
