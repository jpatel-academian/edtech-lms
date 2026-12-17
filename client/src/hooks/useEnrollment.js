import { useQuery } from '@apollo/client/react';
import { ENROLLMENT_CHECK } from '../api/graphql/index.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Whether the current user may use a course's content (enrolled student, or admin).
 * @param {string} courseId
 * @returns {{enrolled: boolean, canAccess: boolean, loading: boolean, refetch: Function}}
 */
export default function useEnrollment(courseId) {
  const { user, isAdmin } = useAuth();
  const { data, loading, refetch } = useQuery(ENROLLMENT_CHECK, { variables: { courseId }, skip: !user || isAdmin });
  const enrolled = Boolean(data?.enrollmentStatus.enrolled);
  return { enrolled, canAccess: isAdmin || enrolled, loading, refetch };
}
