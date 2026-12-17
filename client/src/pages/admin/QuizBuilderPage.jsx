import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import toast from 'react-hot-toast';
import { DELETE_QUIZ, QUIZ, SAVE_QUIZ } from '../../api/graphql/index.js';
import useMutate from '../../hooks/useMutate.js';
import { QUIZ_DEFAULTS } from '../../constants/index.js';
import { validateQuiz } from '../../utils/validators.js';
import { getErrorMessage, isNotFound } from '../../utils/errors.js';
import FormField from '../../components/common/FormField.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import Loader from '../../components/common/Loader.jsx';
import QuestionEditor from '../../components/quiz/QuestionEditor.jsx';

const blankQuestion = () => ({ text: '', options: Array(QUIZ_DEFAULTS.OPTION_COUNT).fill(''), correctIndex: 0 });
const blankQuiz = () => ({ title: '', passingScore: QUIZ_DEFAULTS.PASSING_SCORE, questions: [blankQuestion()] });

/** Drop cached quizzes so students never see a stale one after the admin changes it. */
const evictQuizzes = { update: (cache) => cache.evict({ id: 'ROOT_QUERY', fieldName: 'quiz' }) };

/** MCQ quiz builder (admin). One quiz per course; saving replaces it. */
export default function QuizBuilderPage() {
  const { courseId } = useParams();
  const [form, setForm] = useState(blankQuiz);
  const [exists, setExists] = useState(false);
  const quiz = useQuery(QUIZ, { variables: { courseId }, fetchPolicy: 'network-only' }); // NOT_FOUND = no quiz yet
  const [saveQuiz, saving] = useMutate(SAVE_QUIZ, evictQuizzes);
  const [deleteQuiz] = useMutate(DELETE_QUIZ, evictQuizzes);

  useEffect(() => {
    const q = quiz.data?.quiz;
    if (!q) return;
    setExists(true);
    setForm({
      title: q.title,
      passingScore: q.passingScore,
      questions: q.questions.map((x) => ({ text: x.text, options: x.options, correctIndex: x.correctIndex })),
    });
  }, [quiz.data]);

  const updateQuestion = (i, patch) =>
    setForm((f) => ({ ...f, questions: f.questions.map((q, idx) => (idx === i ? { ...q, ...patch } : q)) }));
  const removeQuestion = (i) => setForm((f) => ({ ...f, questions: f.questions.filter((_, idx) => idx !== i) }));
  const addQuestion = () => setForm((f) => ({ ...f, questions: [...f.questions, blankQuestion()] }));

  const save = async (ev) => {
    ev.preventDefault();
    const msg = validateQuiz(form);
    if (msg) return toast.error(msg);
    const data = await saveQuiz({ courseId, input: { ...form, passingScore: Number(form.passingScore) } }, { success: 'Quiz saved' });
    if (data) setExists(true);
  };

  const removeQuiz = async () => {
    if (!window.confirm('Delete this quiz and all attempts?')) return;
    const data = await deleteQuiz({ courseId }, { success: 'Quiz deleted' });
    if (!data) return;
    setExists(false);
    setForm(blankQuiz());
  };

  if (quiz.loading) return <Loader />;
  if (quiz.error && !isNotFound(quiz.error)) return <ErrorMessage message={getErrorMessage(quiz.error)} onRetry={quiz.refetch} />;

  return (
    <form onSubmit={save} noValidate className="mx-auto max-w-3xl space-y-5">
      <Link to="/admin/courses" className="text-sm text-brand-700 underline">← All courses</Link>
      <h1 className="text-2xl font-bold">{exists ? 'Edit quiz' : 'Create quiz'}</h1>

      <div className="card grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <FormField label="Quiz title" name="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <FormField label="Passing score (%)" name="passingScore" type="number" min="0" max="100" value={form.passingScore}
          onChange={(e) => setForm({ ...form, passingScore: e.target.value })} />
      </div>

      {form.questions.map((q, i) => (
        <QuestionEditor key={i} index={i} question={q} canRemove={form.questions.length > 1}
          onChange={(patch) => updateQuestion(i, patch)} onRemove={() => removeQuestion(i)} />
      ))}

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-outline" onClick={addQuestion}>+ Add question</button>
        <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save quiz'}</button>
        {exists && <button type="button" className="btn-danger" onClick={removeQuiz}>Delete quiz</button>}
      </div>
    </form>
  );
}
