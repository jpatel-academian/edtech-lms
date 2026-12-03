import Badge from '../common/Badge.jsx';

/** Best quiz score per course. */
export default function QuizScoresTable({ scores }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr><th className="p-3">Course</th><th className="p-3">Score</th><th className="p-3">Percentage</th><th className="p-3">Result</th></tr>
        </thead>
        <tbody>
          {scores.map((q, i) => (
            <tr key={i} className="border-t border-slate-100">
              <td className="p-3">{q.course?.title}</td>
              <td className="p-3">{q.score}/{q.total}</td>
              <td className="p-3">{q.percentage}%</td>
              <td className="p-3"><Badge tone={q.passed ? 'success' : 'danger'}>{q.passed ? 'Passed' : 'Failed'}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
