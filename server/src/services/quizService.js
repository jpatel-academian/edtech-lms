import * as quizRepository from '../repositories/quizRepository.js';
import ApiError from '../utils/ApiError.js';

const NO_QUIZ = 'No quiz available for this course';

/**
 * Fetch a course quiz. `correctIndex` is only selected for admins.
 * @param {string} courseId
 * @param {boolean} includeAnswers
 */
export const getQuiz = async (courseId, includeAnswers = false) => {
  const quiz = await quizRepository.findByCourse(courseId);
  if (!quiz) throw ApiError.notFound(NO_QUIZ);

  const questions = await quizRepository.listQuestions(quiz.id, includeAnswers);
  return { id: quiz.id, course: quiz.courseId, title: quiz.title, passingScore: quiz.passingScore, questions };
};

/** Create or replace the single quiz of a course (atomic, inside `upsert_quiz()`). */
export const upsertQuiz = async (courseId, input) => {
  await quizRepository.upsert(courseId, input);
  return getQuiz(courseId, true);
};

export const deleteQuiz = async (courseId) => {
  if (!(await quizRepository.remove(courseId))) throw ApiError.notFound(NO_QUIZ);
};

/**
 * Grade and store a student's attempt. Scoring and input checks live in `submit_quiz()`.
 * @param {string} studentId
 * @param {string} courseId
 * @param {number[]} answers Selected option index per question.
 */
export const submitQuiz = async (studentId, courseId, answers) => {
  const r = await quizRepository.submit(studentId, courseId, answers);
  return {
    attemptId: r.attemptId,
    score: r.finalScore,
    total: r.totalQuestions,
    percentage: r.percent,
    passed: r.isPassed,
    passingScore: r.passMark,
    results: r.results,
  };
};

export const myAttempts = (studentId, courseId) => quizRepository.attemptsByStudentCourse(studentId, courseId);
