import { Link } from 'react-router-dom';
import ProgressBar from '../common/ProgressBar.jsx';

/**
 * Course summary card.
 * @param {{course:object, progress?:number, to?:string, actionLabel?:string}} props
 */
export default function CourseCard({ course, progress, to, actionLabel = 'View course' }) {
  return (
    <div className="card flex flex-col justify-between gap-4">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs">
          <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700">{course.category}</span>
          <span className="text-slate-500">{course.level}</span>
        </div>
        <h3 className="text-lg font-semibold">{course.title}</h3>
        <p className="mt-1 line-clamp-3 text-sm text-slate-600">{course.description}</p>
        {course.lessonCount !== undefined && (
          <p className="mt-2 text-xs text-slate-500">{course.lessonCount} lessons</p>
        )}
      </div>
      {progress !== undefined && <ProgressBar value={progress} />}
      <Link to={to || `/courses/${course._id}`} className="btn-primary">{actionLabel}</Link>
    </div>
  );
}
