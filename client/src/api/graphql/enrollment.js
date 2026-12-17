import { gql } from '@apollo/client';

export const ENROLL = gql`
  mutation Enroll($courseId: ID!) { enroll(courseId: $courseId) { id status } }
`;

export const ENROLLMENT_CHECK = gql`
  query EnrollmentStatus($courseId: ID!) { enrollmentStatus(courseId: $courseId) { enrolled } }
`;

export const MY_ENROLLMENTS = gql`
  query MyEnrollments {
    myEnrollments {
      id status progress completedCount totalLessons completedLessons
      course { id title description category level }
    }
  }
`;
