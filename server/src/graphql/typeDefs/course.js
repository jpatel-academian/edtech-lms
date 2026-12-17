export default `#graphql
  type Instructor {
    id: ID!
    name: String!
  }

  type Course {
    id: ID!
    title: String!
    description: String!
    category: String!
    level: String!
    thumbnail: String
    instructor: Instructor
    lessonCount: Int!
    hasQuiz: Boolean!
    createdAt: DateTime
  }

  type CoursePage {
    courses: [Course!]!
    pagination: Pagination!
  }

  input CourseInput {
    title: String
    description: String
    category: String
    level: String
    thumbnail: String
  }

  extend type Query {
    courses(search: String, category: String, level: String, page: Int, limit: Int): CoursePage!
    course(id: ID!): Course!
  }

  extend type Mutation {
    createCourse(input: CourseInput!): Course!
    updateCourse(id: ID!, input: CourseInput!): Course!
    deleteCourse(id: ID!): Boolean!
  }
`;
