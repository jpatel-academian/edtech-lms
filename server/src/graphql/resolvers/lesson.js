import * as lessonService from '../../services/lessonService.js';
import { requireAdmin, requireCourseAccess } from '../guards.js';
import { assertIds, validateLesson } from '../validation/index.js';

export default {
  Query: {
    lessons: async (_, { courseId }, ctx) => {
      await requireCourseAccess(ctx, courseId);
      return lessonService.listLessons(courseId);
    },
  },
  Mutation: {
    createLesson: (_, { courseId, input }, ctx) => {
      requireAdmin(ctx);
      assertIds({ courseId });
      return lessonService.createLesson(courseId, validateLesson(input));
    },
    updateLesson: (_, { courseId, lessonId, input }, ctx) => {
      requireAdmin(ctx);
      assertIds({ courseId, lessonId });
      return lessonService.updateLesson(courseId, lessonId, validateLesson(input, { partial: true }));
    },
    deleteLesson: async (_, { courseId, lessonId }, ctx) => {
      requireAdmin(ctx);
      assertIds({ courseId, lessonId });
      await lessonService.deleteLesson(courseId, lessonId);
      return true;
    },
  },
};
