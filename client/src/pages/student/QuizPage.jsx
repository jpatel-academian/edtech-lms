import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import toast from 'react-hot-toast';
import { QUIZ, SUBMIT_QUIZ } from '../../api/graphql/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useMutate from '../../hooks/useMutate.js';
import { getErrorMessage } from '../../utils/errors.js';
import Loader from '../../components/common/Loader.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import QuizResult from '../../components/quiz/QuizResult.jsx';

/** MCQ quiz attempt page. Scoring happens on the server. */
export default function QuizPage() {
  const { courseId } = useParams();
  const { isAdmin } = useAuth();
  const quiz = useQuery(QUIZ, { variables: { courseId } });
  const [submitQuiz, submitting] = useMutate(SUBMIT_QUIZ);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  if (!quiz.data) {
    if (!quiz.error) return <Loader />;
    return (
      <div className="space-y-4">
        <ErrorMessage message={getErrorMessage(quiz.error)} />
        <Link to={`/learn/${courseId}`} className="btn-outline">Back to lessons</Link>
      </div>
    );
  }

  const q = quiz.data.quiz;
  const unanswered = q.questions.filter((_, i) => answers[i] === undefined).length;

  const submit = async () => {
    if (unanswered) return toast.error(`Please answer all questions (${unanswered} left)`);
    const data = await submitQuiz({ courseId, answers: q.questions.map((_, i) => answers[i]) });
    if (!data) return;
    setResult(data.submitQuiz);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (result) {
    return <QuizResult result={result} questions={q.questions} onRetry={() => { setResult(null); setAnswers({}); }} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{q.title}</h1>
        <p className="text-sm text-slate-500">{q.questions.length} questions · pass mark {q.passingScore}%</p>
      </div>
      {q.questions.map((question, i) => (
        <div key={question.id} className="card">
          <p className="font-medium">{i + 1}. {question.text}</p>
          <div className="mt-3 space-y-2">
            {question.options.map((opt, oi) => (
              <label key={oi} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${answers[i] === oi ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input type="radio" name={`q${i}`} checked={answers[i] === oi} onChange={() => setAnswers({ ...answers, [i]: oi })} />
                {opt}
              </label>
            ))}
          </div>
        </div>
      ))}
      {isAdmin ? (
        <p className="text-sm text-slate-500">Admins can preview the quiz but cannot submit attempts.</p>
      ) : (
        <button onClick={submit} disabled={submitting} className="btn-primary">{submitting ? 'Submitting...' : 'Submit quiz'}</button>
      )}
    </div>
  );
}
