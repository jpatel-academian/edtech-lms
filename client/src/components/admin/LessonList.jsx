/**
 * Lessons with edit / delete actions.
 * @param {{lessons:object[], onEdit:(l:object)=>void, onDelete:(l:object)=>void}} props
 */
export default function LessonList({ lessons, onEdit, onDelete }) {
  return (
    <div className="card divide-y divide-slate-100 p-0">
      {lessons.length === 0 && <p className="p-5 text-center text-slate-500">No lessons yet.</p>}
      {lessons.map((l, i) => (
        <div key={l._id} className="flex items-center justify-between gap-3 p-4">
          <span className="font-medium">{i + 1}. {l.title}</span>
          <span className="space-x-3 text-sm">
            <button onClick={() => onEdit(l)} className="text-brand-700 underline">Edit</button>
            <button onClick={() => onDelete(l)} className="text-red-600 underline">Delete</button>
          </span>
        </div>
      ))}
    </div>
  );
}
