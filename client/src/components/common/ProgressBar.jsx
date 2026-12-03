/** @param {{value:number}} props value 0-100 */
export default function ProgressBar({ value = 0 }) {
  return (
    <div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${value}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">{value}% complete</p>
    </div>
  );
}
