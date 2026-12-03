/**
 * Lesson list with completion ticks.
 * @param {{lessons:object[], activeId:string, completedIds:string[], onSelect:(id:string)=>void}} props
 */
export default function LessonSidebar({ lessons, activeId, completedIds, onSelect }) {
  return (
    <aside className="card h-fit p-3 md:col-span-1">
      <h2 className="mb-2 px-2 text-sm font-semibold text-slate-500">LESSONS</h2>
      {lessons.length === 0 && <p className="px-2 text-sm text-slate-500">No lessons yet.</p>}
      <ul className="space-y-1">
        {lessons.map((l, i) => (
          <li key={l._id}>
            <button
              onClick={() => onSelect(l._id)}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm ${l._id === activeId ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-100'}`}
            >
              <span>{completedIds.includes(l._id) ? '✅' : '⚪'}</span>
              <span>{i + 1}. {l.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
