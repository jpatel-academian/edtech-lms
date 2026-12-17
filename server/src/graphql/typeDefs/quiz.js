export default `#graphql
  type Question {
    id: ID!
    text: String!
    options: [String!]!
    "Only returned to admins; null for students."
    correctIndex: Int
  }

  type Quiz {
    id: ID!
    course: ID!
    title: String!
    passingScore: Int!
    questions: [Question!]!
  }

  type QuestionResult {
    selected: Int
    correctIndex: Int!
    correct: Boolean!
  }

  type QuizResult {
    attemptId: ID!
    score: Int!
    total: Int!
    percentage: Int!
    passed: Boolean!
    passingScore: Int!
    results: [QuestionResult!]!
  }

  type QuizAttempt {
    id: ID!
    score: Int!
    total: Int!
    percentage: Int!
    passed: Boolean!
    attemptedAt: DateTime
  }

  input QuestionInput {
    text: String
    options: [String!]
    correctIndex: Int
  }

  input QuizInput {
    title: String
    passingScore: Int
    questions: [QuestionInput!]
  }

  extend type Query {
    quiz(courseId: ID!): Quiz!
    myAttempts(courseId: ID!): [QuizAttempt!]!
  }

  extend type Mutation {
    saveQuiz(courseId: ID!, input: QuizInput!): Quiz!
    deleteQuiz(courseId: ID!): Boolean!
    submitQuiz(courseId: ID!, answers: [Int!]): QuizResult!
  }
`;
