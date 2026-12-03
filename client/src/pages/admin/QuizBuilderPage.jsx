import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { quizApi } from '../../api/services.js';
import { QUIZ_DEFAULTS } from '../../constants/index.js';
import { getErrorMessage } from '../../utils/errors.js';
import { validateQuiz } from '../../utils/validators.js';
import FormField from '../../components/common/FormField.jsx';
import Loader from '../../components/common/Loader.jsx';
import QuestionEditor from '../../components/quiz/QuestionEditor.jsx';

const blankQuestion = () => ({ text: '', options: Array(QUIZ_DEFAULTS.OPTION_COUNT).fill(''), correctIndex: 0 });
const blankQuiz = () => ({ title: '', passingScore: QUIZ_DEFAULTS.PASSING_SCORE, questions: [blankQuestion()] });

/** MCQ quiz builder (admin). One quiz per course; saving replaces it. */
export default function QuizBuilderPage() {
  const { courseId } = useParams();
  const [form, setForm] = useState(blankQuiz);
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    quizApi.get(courseId)
      .then((q) => {
        setExists(true);
        setForm({
          title: q.title,
          passingScore: q.passingScore,
          questions: q.questions.map((x) => ({ text: x.text, options: x.options, correctIndex: x.correctIndex })),
        });
      })
      .catch(() => {}) // 404 = no quiz yet
      .finally(() => setLoading(false));
  }, [courseId]);

  const updateQuestion = (i, patch) =>
    setForm((f) => ({ ...f, questions: f.questions.map((q, idx) => (idx === i ? { ...q, ...patch } : q)) }));
  const removeQuestion = (i) => setForm((f) => ({ ...f, questions: f.questions.filter((_, idx) => idx !== i) }));
  const addQuestion = () => setForm((f) => ({ ...f, questions: [...f.questions, blankQuestion()] }));

  const save = async (ev) => {
    ev.preventDefault();
    const msg = validateQuiz(form);
    if (msg) return toast.error(msg);
    setSaving(true);
    try {
      await quizApi.save(courseId, { ...form, passingScore: Number(form.passingScore) });
      setExists(true);
      toast.success('Quiz saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeQuiz = async () => {
    if (!window.confirm('Delete this quiz and all attempts?')) return;
    try {
      await quizApi.remove(courseId);
      setExists(false);
      setForm(blankQuiz());
      toast.success('Quiz deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Loader />;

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
