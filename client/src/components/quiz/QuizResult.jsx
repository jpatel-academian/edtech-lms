/** Score summary shown after submitting a quiz. */
export default function QuizResult({ result, questions, onRetry }) {
  return (
    <div className="space-y-5">
      <div className={`card text-center ${result.passed ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
        <p className="text-4xl font-bold">{result.score} / {result.total}</p>
        <p className="mt-1 text-lg">{result.percentage}% — {result.passed ? 'Passed 🎉' : 'Not passed'}</p>
        <p className="text-sm text-slate-500">Passing score: {result.passingScore}%</p>
        <button onClick={onRetry} className="btn-outline mt-4">Retake quiz</button>
      </div>
      <div className="space-y-3">
        {questions.map((q, i) => {
          const r = result.results[i];
          return (
            <div key={q._id} className="card">
              <p className="font-medium">{i + 1}. {q.text}</p>
              <p className={`mt-1 text-sm ${r.correct ? 'text-green-700' : 'text-red-700'}`}>
                Your answer: {q.options[r.selected]} {r.correct ? '✓' : '✗'}
              </p>
              {!r.correct && <p className="text-sm text-slate-600">Correct answer: {q.options[r.correctIndex]}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
