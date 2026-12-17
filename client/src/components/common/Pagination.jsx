/**
 * Previous / next pager. Renders nothing for a single page.
 * @param {{page: number, pages: number, onChange: (page: number) => void}} props
 */
export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3">
      <button className="btn-outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span className="text-sm text-slate-600">Page {page} of {pages}</span>
      <button className="btn-outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}
