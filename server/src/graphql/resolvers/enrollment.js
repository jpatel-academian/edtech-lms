import * as enrollmentService from '../../services/enrollmentService.js';
import { requireEnrollment, requireStudent } from '../guards.js';
import { assertIds } from '../validation/index.js';

export default {
  Query: {
    myEnrollments: (_, __, ctx) => enrollmentService.myEnrollments(requireStudent(ctx).id),
    enrollmentStatus: (_, { courseId }, ctx) => {
      const student = requireStudent(ctx);
      assertIds({ courseId });
      return enrollmentService.getEnrollmentStatus(student.id, courseId);
    },
  },
  Mutation: {
    enroll: (_, { courseId }, ctx) => {
      const student = requireStudent(ctx);
      assertIds({ courseId });
      return enrollmentService.enroll(student.id, courseId);
    },
    completeLesson: async (_, { courseId, lessonId }, ctx) => {
      const student = requireStudent(ctx);
      assertIds({ lessonId });
      await requireEnrollment(student, courseId);
      return enrollmentService.completeLesson(student.id, courseId, lessonId);
    },
  },
};
