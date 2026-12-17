import { gql } from '@apollo/client';

const ENROLLMENT_FIELDS = gql`
  fragment EnrollmentFields on MyEnrollment {
    id status progress completedCount totalLessons
    course { id title category level }
  }
`;

const SCORE_FIELDS = gql`
  fragment ScoreFields on QuizScore {
    score total percentage passed attemptedAt
    course { id title }
  }
`;

export const STUDENT_DASHBOARD = gql`
  ${ENROLLMENT_FIELDS}
  ${SCORE_FIELDS}
  query StudentDashboard {
    studentDashboard {
      stats { enrolled completed inProgress averageProgress quizzesAttempted }
      enrolledCourses { ...EnrollmentFields }
      completedCourses { ...EnrollmentFields }
      quizScores { ...ScoreFields }
    }
  }
`;

export const ADMIN_DASHBOARD = gql`
  query AdminDashboard { adminDashboard { courses students enrollments attempts } }
`;
