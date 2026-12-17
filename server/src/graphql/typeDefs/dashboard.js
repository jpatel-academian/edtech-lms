export default `#graphql
  type DashboardStats {
    enrolled: Int!
    completed: Int!
    inProgress: Int!
    averageProgress: Int!
    quizzesAttempted: Int!
  }

  type QuizScore {
    course: Course
    score: Int!
    total: Int!
    percentage: Int!
    passed: Boolean!
    attemptedAt: DateTime
  }

  type StudentDashboard {
    stats: DashboardStats!
    enrolledCourses: [MyEnrollment!]!
    completedCourses: [MyEnrollment!]!
    quizScores: [QuizScore!]!
  }

  type AdminDashboard {
    courses: Int!
    students: Int!
    enrollments: Int!
    attempts: Int!
  }

  extend type Query {
    studentDashboard: StudentDashboard!
    adminDashboard: AdminDashboard!
  }
`;
