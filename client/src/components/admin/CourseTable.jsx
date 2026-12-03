import { Link } from 'react-router-dom';

/**
 * Admin course table.
 * @param {{courses:object[], onDelete:(course:object)=>void}} props
 */
export default function CourseTable({ courses, onDelete }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr><th className="p-3">Title</th><th className="p-3">Category</th><th className="p-3">Level</th><th className="p-3">Lessons</th><th className="p-3 text-right">Actions</th></tr>
        </thead>
        <tbody>
          {courses.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-slate-500">No courses found.</td></tr>}
          {courses.map((c) => (
            <tr key={c._id} className="border-t border-slate-100">
              <td className="p-3 font-medium">{c.title}</td>
              <td className="p-3">{c.category}</td>
              <td className="p-3">{c.level}</td>
              <td className="p-3">{c.lessonCount}</td>
              <td className="space-x-2 p-3 text-right whitespace-nowrap">
                <Link to={`/admin/courses/${c._id}/lessons`} className="text-brand-700 underline">Lessons</Link>
                <Link to={`/admin/courses/${c._id}/quiz`} className="text-brand-700 underline">Quiz</Link>
                <Link to={`/admin/courses/${c._id}/edit`} className="text-brand-700 underline">Edit</Link>
                <button onClick={() => onDelete(c)} className="text-red-600 underline">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
