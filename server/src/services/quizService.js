import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import ApiError from '../utils/ApiError.js';

/**
 * Score a submission. Pure function so it is trivially unit-testable.
 * @param {Array<{correctIndex:number}>} questions Questions including `correctIndex`.
 * @param {number[]} answers Selected option index per question.
 * @param {number} passingScore Pass mark as a percentage.
 * @returns {{score:number,total:number,percentage:number,passed:boolean,results:Array<{correct:boolean,correctIndex:number,selected:number}>}}
 */
export const scoreQuiz = (questions, answers, passingScore) => {
  const results = questions.map((q, i) => ({
    selected: answers[i],
    correctIndex: q.correctIndex,
    correct: answers[i] === q.correctIndex,
  }));
  const score = results.filter((r) => r.correct).length;
  const total = questions.length;
  const percentage = total === 0 ? 0 : Math.round((score / total) * 100);
  return { score, total, percentage, passed: percentage >= passingScore, results };
};

/** Create or replace the single quiz of a course. */
export const upsertQuiz = async (courseId, { title, passingScore, questions }) => {
  for (const q of questions) {
    if (q.correctIndex >= q.options.length) {
      throw ApiError.badRequest(`Correct answer is out of range for question "${q.text}"`);
    }
  }
  const quiz = await Quiz.findOneAndUpdate(
    { course: courseId },
    { course: courseId, title, passingScore, questions },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return quiz;
};

/**
 * Fetch a course quiz. Answers are included only for admins.
 * @param {string} courseId
 * @param {boolean} includeAnswers
 */
export const getQuiz = async (courseId, includeAnswers = false) => {
  const q = Quiz.findOne({ course: courseId });
  if (includeAnswers) q.select('+questions.correctIndex');
  const quiz = await q;
  if (!quiz) throw ApiError.notFound('No quiz available for this course');
  return quiz;
};

export const deleteQuiz = async (courseId) => {
  const quiz = await Quiz.findOneAndDelete({ course: courseId });
  if (!quiz) throw ApiError.notFound('No quiz available for this course');
  await QuizAttempt.deleteMany({ quiz: quiz._id });
};

/**
 * Grade and store a student's attempt.
 * @throws {ApiError} 400 when answer count/ranges do not match the quiz.
 */
export const submitQuiz = async (studentId, courseId, answers) => {
  const quiz = await Quiz.findOne({ course: courseId }).select('+questions.correctIndex');
  if (!quiz) throw ApiError.notFound('No quiz available for this course');

  if (answers.length !== quiz.questions.length) {
    throw ApiError.badRequest(`Please answer all ${quiz.questions.length} questions`);
  }
  const outOfRange = answers.some((a, i) => a >= quiz.questions[i].options.length);
  if (outOfRange) throw ApiError.badRequest('One or more answers are invalid');

  const result = scoreQuiz(quiz.questions, answers, quiz.passingScore);
  const attempt = await QuizAttempt.create({
    student: studentId,
    quiz: quiz._id,
    course: courseId,
    answers,
    score: result.score,
    total: result.total,
    percentage: result.percentage,
    passed: result.passed,
  });
  return { attemptId: attempt._id, ...result, passingScore: quiz.passingScore };
};

export const myAttempts = (studentId, courseId) =>
  QuizAttempt.find({ student: studentId, course: courseId }).sort('-attemptedAt').select('-answers');
