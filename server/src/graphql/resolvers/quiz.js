import * as quizService from '../../services/quizService.js';
import { ROLES } from '../../constants/index.js';
import { requireAdmin, requireCourseAccess, requireEnrollment, requireStudent } from '../guards.js';
import { assertIds, validateAnswers, validateQuiz } from '../validation/index.js';

export default {
  Query: {
    quiz: async (_, { courseId }, ctx) => {
      const user = await requireCourseAccess(ctx, courseId);
      return quizService.getQuiz(courseId, user.role === ROLES.ADMIN);
    },
    myAttempts: async (_, { courseId }, ctx) => {
      const student = await requireEnrollment(requireStudent(ctx), courseId);
      return quizService.myAttempts(student.id, courseId);
    },
  },
  Mutation: {
    saveQuiz: (_, { courseId, input }, ctx) => {
      requireAdmin(ctx);
      assertIds({ courseId });
      return quizService.upsertQuiz(courseId, validateQuiz(input));
    },
    deleteQuiz: async (_, { courseId }, ctx) => {
      requireAdmin(ctx);
      assertIds({ courseId });
      await quizService.deleteQuiz(courseId);
      return true;
    },
    submitQuiz: async (_, { courseId, answers }, ctx) => {
      const student = requireStudent(ctx);
      const valid = validateAnswers(answers);
      await requireEnrollment(student, courseId);
      return quizService.submitQuiz(student.id, courseId, valid);
    },
  },
  Question: {
    // Defence in depth: answers never reach students, even if a service forgets to hide them.
    correctIndex: (q, _, ctx) => (ctx.user?.role === ROLES.ADMIN ? q.correctIndex : null),
  },
};
