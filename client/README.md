# LMS Client (React · Vite · Tailwind CSS)

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Dev server on http://localhost:5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |

## Environment
`.env` → `VITE_API_URL=http://localhost:5000/api/v1`

## Folder structure
```
src/
├── api/          axios instance (JWT + error interceptors) and per-module API calls
├── constants/    ROLES, COURSE_LEVELS, TOKEN_KEY, EMAIL_REGEX, homeForRole()
├── components/
│   ├── common/   Navbar, Loader, ErrorMessage, FormField, ProgressBar, StatCard, Badge
│   ├── course/   CourseCard, RecentCourses
│   ├── dashboard/ EnrolledCourseCard, QuizScoresTable
│   ├── lesson/   LessonSidebar, LessonContent
│   ├── quiz/     QuestionEditor, QuizResult
│   └── admin/    CourseTable, LessonForm, LessonList
├── context/      AuthContext (user, login, register, logout, isAdmin)
├── store/        Redux Toolkit demo: recentCourses slice + logger middleware
├── hooks/        useFetch (data/loading/error), useForm (values/errors/handleChange)
├── pages/        public/, auth/, student/, admin/  (thin: fetch + compose components)
├── routes/       AppRoutes + ProtectedRoute (login + role guard)
├── utils/        errors.js (API message helpers), validators.js (form validation)
├── index.css     Tailwind import + small reusable component classes
└── main.jsx
```

**Conventions**
- Pages fetch data and compose components; presentational pieces live in `components/`.
- Form validation lives in `utils/validators.js`; form state uses `useForm`.
- No hard-coded role/level strings: import from `constants/`.

## Routes
| Path | Access | Page |
|---|---|---|
| `/` | public | Course catalog with search, level filter, pagination |
| `/courses/:id` | public | Course detail, enroll / continue |
| `/login`, `/register` | public | Auth forms |
| `/dashboard`, `/my-courses` | student | Dashboard and enrolled courses |
| `/learn/:courseId` | enrolled student / admin | Lesson viewer, mark complete |
| `/learn/:courseId/quiz` | enrolled student / admin | Quiz attempt and result |
| `/admin/courses` | admin | Course table + overview stats |
| `/admin/courses/new`, `/:id/edit` | admin | Course form |
| `/admin/courses/:id/lessons` | admin | Lesson management |
| `/admin/courses/:id/quiz` | admin | Quiz builder |

## Notes
- Client-side validation improves UX; the **API is the source of truth** and its messages are shown via toasts / inline errors.
- A 401 on a protected call clears the session and redirects to `/login`.
- Styling is Tailwind CSS v4 (`@tailwindcss/vite`); the brand colour is defined in `index.css` under `@theme`.
