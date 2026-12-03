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

      {/* Lessons/quiz: students (if enrolled) and admins (preview) */}
      <Route element={<ProtectedRoute />}>
        <Route path="/learn/:courseId" element={<LessonViewerPage />} />
        <Route path="/learn/:courseId/quiz" element={<QuizPage />} />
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
