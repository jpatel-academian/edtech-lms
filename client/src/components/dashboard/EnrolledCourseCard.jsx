import { Link } from 'react-router-dom';
import { ENROLLMENT_STATUS } from '../../constants/index.js';
import Badge from '../common/Badge.jsx';
import ProgressBar from '../common/ProgressBar.jsx';

/** One enrolled course with progress, shown on the student dashboard. */
export default function EnrolledCourseCard({ enrollment: e }) {
  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">{e.course.title}</h3>
        {e.status === ENROLLMENT_STATUS.COMPLETED && <Badge tone="success">Completed</Badge>}
      </div>
      <ProgressBar value={e.progress} />
      <p className="text-xs text-slate-500">{e.completedCount}/{e.totalLessons} lessons done</p>
      <Link to={`/learn/${e.course._id}`} className="btn-outline">Open course</Link>
    </div>
  );
}
