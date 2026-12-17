import * as courseService from '../../services/courseService.js';
import { requireAdmin } from '../guards.js';
import { assertIds, validateCourse, validateCourseList } from '../validation/index.js';

export default {
  Query: {
    courses: (_, args) => {
      validateCourseList(args);
      return courseService.listCourses(args);
    },
    course: (_, { id }) => {
      assertIds({ courseId: id });
      return courseService.getCourse(id);
    },
  },
  Mutation: {
    createCourse: (_, { input }, ctx) => {
      const admin = requireAdmin(ctx);
      return courseService.createCourse(validateCourse(input), admin.id);
    },
    updateCourse: (_, { id, input }, ctx) => {
      requireAdmin(ctx);
      assertIds({ courseId: id });
      return courseService.updateCourse(id, validateCourse(input, { partial: true }));
    },
    deleteCourse: async (_, { id }, ctx) => {
      requireAdmin(ctx);
      assertIds({ courseId: id });
      await courseService.deleteCourse(id);
      return true;
    },
  },
  // Computed fields: only run when a client asks for them, and are batched per request.
  Course: {
    instructor: (course, _, ctx) => course.instructor ?? ctx.loaders.user.load(course.instructorId),
    lessonCount: (course, _, ctx) => course.lessonCount ?? ctx.loaders.lessonCount.load(course.id),
    hasQuiz: (course, _, ctx) => course.hasQuiz ?? ctx.loaders.hasQuiz.load(course.id),
  },
};
