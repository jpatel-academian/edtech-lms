# EduConnect Client (React · Apollo Client · Vite · Tailwind CSS)

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Dev server on http://localhost:5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |

## Environment
`.env` → `VITE_API_URL=http://localhost:5000/graphql`

## Folder structure
```
src/
├── api/          apolloClient.js (JWT header + 401 handling, cache-and-network), graphql/<module>.js documents
├── constants/    ROLES, COURSE_LEVELS, TOKEN_KEY, EMAIL_REGEX, homeForRole()
├── components/
│   ├── common/   Navbar, Loader, ErrorMessage, QueryResult, Pagination, FormField, ProgressBar, StatCard, Badge
│   ├── course/   CourseCard, CourseGrid, RecentCourses
│   ├── dashboard/ EnrolledCourseCard, QuizScoresTable
│   ├── lesson/   LessonSidebar, LessonContent
│   ├── quiz/     QuestionEditor, QuizResult
│   ├── post/     PostCard, PostComposer, PostFeed, LikeButton, RichText (#tags and @mentions), TrendingTags, CommentForm, CommentItem (threaded replies), CommentList
│   ├── user/     Avatar, RoleBadge, UserLink, UserCard, UserList, SuggestedUsers, FollowButton, ProfileHeader, ProfileEditForm
│   └── admin/    CourseTable, LessonForm, LessonList
├── context/      AuthContext (user, loading, isAdmin, login, register, logout, updateUser)
├── store/        Redux Toolkit demo: recentCourses slice + logger middleware
├── hooks/        useMutate, usePagedQuery, useEnrollment, useTaggableCourses, useDebounce, useForm
├── pages/        public/, auth/, student/, admin/, community/, people/  (thin: query + compose components)
├── routes/       AppRoutes + ProtectedRoute (login + role guard)
├── utils/        errors.js (GraphQL error helpers), validators.js (form validation), format.js (dates)
├── index.css     Tailwind import + small reusable component classes
└── main.jsx      BrowserRouter > ApolloProvider > Redux Provider > AuthProvider
```

**Conventions**
- Data comes from Apollo hooks: `useQuery` for reads, wrapped in `<QueryResult query={...}>` for loading / error states.
- Writes use `useMutate(DOCUMENT, options)` → `[run(variables, { success, onError }), loading]`; it toasts errors.
  Pass `refetchQueries: ['OperationName']` to refresh lists, or `update` to patch the cache.
- Lists use `usePagedQuery`; remount with a `key` to reset the page when filters change.
- Like / follow buttons use `optimisticResponse` plus `cache.modify`, so the UI updates instantly.
- GraphQL documents live in `api/graphql/<module>.js` and are re-exported from `api/graphql/index.js`.
- All entity ids are `id` (UUID strings). Another user's email is never returned.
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
| `/community` | logged in | All discussion posts + composer |
| `/feed` | logged in | Posts from people you follow |
| `/courses/:courseId/discussion` | logged in | Course discussion (posting needs enrollment) |
| `/posts/:postId` | logged in | Post with comments (delete for author / admin) |
| `/people` | logged in | Search learners, follow / unfollow |
| `/users/:userId` | logged in | Profile with @username (edit your own name, username, bio) |
| `/users/:userId/followers`, `/following` | logged in | Follower / following lists |
| `/admin/courses` | admin | Course table + overview stats |
| `/admin/courses/new`, `/:id/edit` | admin | Course form |
| `/admin/courses/:id/lessons` | admin | Lesson management |
| `/admin/courses/:id/quiz` | admin | Quiz builder |

## Notes
- Client-side validation improves UX; the **API is the source of truth** and its messages are shown via toasts / inline errors.
- A 401 on a protected call clears the session and redirects to `/login`.
- Styling is Tailwind CSS v4 (`@tailwindcss/vite`); the brand colour is defined in `index.css` under `@theme`.

### Hashtags, mentions and threads
- `#tag` in a post links to `/community?tag=tag` (filtered board, with a removable chip and a "Trending this week" panel).
- `@username` links to the profile when the server recorded the mention; the Feed page has a **Mentions** tab.
- Comments are a tree: **Reply** opens an inline form (up to 4 levels); deleting a comment removes its replies.
- The People page shows **People you may know** (friends of friends first).
