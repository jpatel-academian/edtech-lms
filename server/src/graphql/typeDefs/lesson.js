export default `#graphql
  type Lesson {
    id: ID!
    course: ID!
    title: String!
    content: String!
    videoUrl: String
    order: Int!
  }

  input LessonInput {
    title: String
    content: String
    videoUrl: String
    order: Int
  }

  extend type Query {
    lessons(courseId: ID!): [Lesson!]!
  }

  extend type Mutation {
    createLesson(courseId: ID!, input: LessonInput!): Lesson!
    updateLesson(courseId: ID!, lessonId: ID!, input: LessonInput!): Lesson!
    deleteLesson(courseId: ID!, lessonId: ID!): Boolean!
  }
`;
