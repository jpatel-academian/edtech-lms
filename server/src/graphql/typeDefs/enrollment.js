export default `#graphql
  type Enrollment {
    id: ID!
    status: EnrollmentStatus!
    enrolledAt: DateTime
  }

  type EnrollmentCheck {
    enrolled: Boolean!
  }

  "An enrollment with its course and computed progress."
  type MyEnrollment {
    id: ID!
    course: Course!
    enrolledAt: DateTime
    completedLessons: [ID!]!
    completedCount: Int!
    totalLessons: Int!
    progress: Int!
    status: EnrollmentStatus!
  }

  type LessonProgress {
    progress: Int!
    status: EnrollmentStatus!
    completedLessons: [ID!]!
  }

  extend type Query {
    myEnrollments: [MyEnrollment!]!
    enrollmentStatus(courseId: ID!): EnrollmentCheck!
  }

  extend type Mutation {
    enroll(courseId: ID!): Enrollment!
    completeLesson(courseId: ID!, lessonId: ID!): LessonProgress!
  }
`;
