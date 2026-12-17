import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute.jsx';
import { ROLES } from '../constants/index.js';
import CoursesPage from '../pages/public/CoursesPage.jsx';
import CourseDetailPage from '../pages/public/CourseDetailPage.jsx';
import NotFoundPage from '../pages/public/NotFoundPage.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import DashboardPage from '../pages/student/DashboardPage.jsx';
import MyCoursesPage from '../pages/student/MyCoursesPage.jsx';
import LessonViewerPage from '../pages/student/LessonViewerPage.jsx';
import QuizPage from '../pages/student/QuizPage.jsx';
import AdminCoursesPage from '../pages/admin/AdminCoursesPage.jsx';
import CourseFormPage from '../pages/admin/CourseFormPage.jsx';
import ManageLessonsPage from '../pages/admin/ManageLessonsPage.jsx';
import QuizBuilderPage from '../pages/admin/QuizBuilderPage.jsx';
import CommunityPage from '../pages/community/CommunityPage.jsx';
import FeedPage from '../pages/community/FeedPage.jsx';
import CourseDiscussionPage from '../pages/community/CourseDiscussionPage.jsx';
import PostDetailPage from '../pages/community/PostDetailPage.jsx';
import PeoplePage from '../pages/people/PeoplePage.jsx';
import ProfilePage from '../pages/people/ProfilePage.jsx';
import FollowListPage from '../pages/people/FollowListPage.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<CoursesPage />} />
      <Route path="/courses/:courseId" element={<CourseDetailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute roles={[ROLES.STUDENT]} />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/my-courses" element={<MyCoursesPage />} />
      </Route>

      {/* Any logged-in user. Lessons/quiz/discussion access is enforced by the API (enrolled or admin). */}
      <Route element={<ProtectedRoute />}>
        <Route path="/learn/:courseId" element={<LessonViewerPage />} />
        <Route path="/learn/:courseId/quiz" element={<QuizPage />} />
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/courses/:courseId/discussion" element={<CourseDiscussionPage />} />
        <Route path="/posts/:postId" element={<PostDetailPage />} />
        <Route path="/people" element={<PeoplePage />} />
        <Route path="/users/:userId" element={<ProfilePage />} />
        <Route path="/users/:userId/followers" element={<FollowListPage type="followers" />} />
        <Route path="/users/:userId/following" element={<FollowListPage type="following" />} />
      </Route>

      <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
        <Route path="/admin/courses" element={<AdminCoursesPage />} />
        <Route path="/admin/courses/new" element={<CourseFormPage />} />
        <Route path="/admin/courses/:courseId/edit" element={<CourseFormPage />} />
        <Route path="/admin/courses/:courseId/lessons" element={<ManageLessonsPage />} />
        <Route path="/admin/courses/:courseId/quiz" element={<QuizBuilderPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
