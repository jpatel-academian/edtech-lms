import { QUIZ_LIMITS } from '../../constants/index.js';
import { createChecker, isBlank, isMissing, trim } from './common.js';

const { MIN_OPTIONS, MAX_OPTIONS } = QUIZ_LIMITS;

/** Validate a quiz (title, pass mark and every question). */
export const validateQuiz = (input) => {
  const c = createChecker();
  c.check('title', !isBlank(input.title), 'Quiz title is required');
  if (!isMissing(input.passingScore)) c.check('passingScore', input.passingScore >= 0 && input.passingScore <= 100, 'Passing score must be 0-100');

  const questions = input.questions || [];
  c.check('questions', questions.length >= 1, 'Add at least one question');
  questions.forEach((q) => {
    c.check('questions.text', !isBlank(q.text), 'Every question needs text');
    const options = q.options || [];
    c.check('questions.options', options.length >= MIN_OPTIONS && options.length <= MAX_OPTIONS, `Every question needs ${MIN_OPTIONS}-${MAX_OPTIONS} options`);
    c.check('questions.options', options.every((o) => !isBlank(o)), 'Options cannot be empty');
    c.check('questions.correctIndex', !isMissing(q.correctIndex) && q.correctIndex >= 0, 'Every question needs a correct answer');
  });
  c.done();

  return {
    title: trim(input.title),
    passingScore: input.passingScore ?? undefined,
    questions: questions.map((q) => ({ text: trim(q.text), options: q.options.map(trim), correctIndex: q.correctIndex })),
  };
};

/** Validate submitted answers (option indexes). */
export const validateAnswers = (answers) => {
  const c = createChecker();
  c.check('answers', Array.isArray(answers) && answers.length >= 1, 'Answers are required');
  c.check('answers', (answers || []).every((a) => a >= 0), 'Each answer must be an option index');
  c.done();
  return answers;
};
