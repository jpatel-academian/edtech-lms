import { useQuery } from '@apollo/client/react';
import { COURSES, MY_ENROLLMENTS } from '../api/graphql/index.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Courses the user may tag a post with: enrolled courses (students) or every course (admins).
 * @returns {{id: string, title: string}[]}
 */
export default function useTaggableCourses() {
  const { isAdmin } = useAuth();
  const mine = useQuery(MY_ENROLLMENTS, { skip: isAdmin });
  const all = useQuery(COURSES, { variables: { limit: 50 }, skip: !isAdmin });
  if (isAdmin) return all.data?.courses.courses ?? [];
  return (mine.data?.myEnrollments ?? []).map((e) => e.course);
}
