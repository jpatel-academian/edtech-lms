import Badge from '../common/Badge.jsx';

/**
 * Lesson body with "mark complete" action (hidden for admins).
 * @param {{lesson?:object, done:boolean, canComplete:boolean, saving:boolean, onComplete:()=>void}} props
 */
export default function LessonContent({ lesson, done, canComplete, saving, onComplete }) {
  if (!lesson) {
    return <section className="card md:col-span-3"><p className="text-slate-500">Select a lesson to begin.</p></section>;
  }
  return (
    <section className="card md:col-span-3">
      <h2 className="text-xl font-semibold">{lesson.title}</h2>
      {lesson.videoUrl && (
        <a href={lesson.videoUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-brand-700 underline">▶ Watch video</a>
      )}
      <div className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{lesson.content}</div>
      {canComplete && (
        <div className="mt-6">
          {done ? (
            <Badge tone="success">Completed ✓</Badge>
          ) : (
            <button onClick={onComplete} disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Mark as completed'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
