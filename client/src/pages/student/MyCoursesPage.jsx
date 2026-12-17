import { Link } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { MY_ENROLLMENTS } from '../../api/graphql/index.js';
import { ENROLLMENT_STATUS } from '../../constants/index.js';
import CourseCard from '../../components/course/CourseCard.jsx';
import QueryResult from '../../components/common/QueryResult.jsx';

/** All courses the student is enrolled in. */
export default function MyCoursesPage() {
  const enrollments = useQuery(MY_ENROLLMENTS);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">My Courses</h1>
      <QueryResult query={enrollments}>
        {({ myEnrollments }) =>
          myEnrollments.length === 0 ? (
            <p className="text-slate-500">Nothing here yet. <Link to="/" className="text-brand-700 underline">Find a course</Link></p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myEnrollments.map((e) => (
                <CourseCard key={e.id} course={{ ...e.course, lessonCount: e.totalLessons }} progress={e.progress}
                  to={`/learn/${e.course.id}`} actionLabel={e.status === ENROLLMENT_STATUS.COMPLETED ? 'Review' : 'Continue'} />
              ))}
            </div>
          )
        }
      </QueryResult>
    </div>
  );
}
