# EduConnect Server (Node.js · Express · GraphQL · PostgreSQL)

GraphQL API served at `POST /graphql` (Apollo Server on Express). In development, open
http://localhost:5000/graphql in a browser for the Apollo Sandbox. `GET /health` is a plain health check.

Errors follow one shape, so the UI can always show a meaningful message:
```json
{ "errors": [{ "message": "Email is required",
               "extensions": { "code": "BAD_USER_INPUT", "status": 400,
                               "errors": [{ "field": "email", "message": "Email is required" }] } }] }
```
`extensions.code` is one of `BAD_USER_INPUT` (400) · `UNAUTHENTICATED` (401) · `FORBIDDEN` (403) · `NOT_FOUND` (404) · `CONFLICT` (409) · `INTERNAL_SERVER_ERROR` (500).

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Start with nodemon (auto-restart on save) |
| `npm start` | Start in production mode |
| `npm run db:create` | Create the database if missing |
| `npm run db:migrate` | Apply pending SQL migrations |
| `npm run db:reset -- --force` | Drop and re-create the schema (**deletes data**) |
| `npm run seed` | Create DB if needed, migrate, then load demo data |
| `npm test` | All tests (`node --test`) on a `<db>_test` database |
| `npm run test:db` | Database tests: constraints, triggers, PL/pgSQL functions (`src/tests/db/`) |
| `npm run test:repo` | Repository tests on seeded data (`src/tests/repositories/`) |
| `npm run test:api` | End-to-end GraphQL checks (`src/tests/smoke.test.js`) |

## Environment (`.env`)
| Variable | Default | Description |
|---|---|---|
| `PORT` | 5000 | API port |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/educonnect` | PostgreSQL connection string |
| `TEST_DATABASE_URL` | `<DATABASE_URL db>_test` | Database used by the tests (never your dev data) |
| `DB_POOL_MAX` | 10 | Max pooled connections |
| `JWT_SECRET` | – | **Change in production** |
| `JWT_EXPIRES_IN` | 7d | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin |

## Folder structure
```
src/
├── config/        env + pg Pool (many / one helpers, camelCased rows)
├── constants/     shared enums: ROLES, COURSE_LEVELS, ENROLLMENT_STATUS, limits
├── db/
│   ├── migrations/  001_schema · 002_views · 003_functions (PL/pgSQL) · 004_triggers · 005_fk_indexes
│   │                006-009: usernames, hashtags, mentions, threads (schema → functions → data backfill → constraints)
│   ├── migrate.js   ensureDatabase, migrate (tracked in schema_migrations), resetSchema
│   └── cli.js       create | migrate | reset
├── repositories/  data access, the only code that runs SQL (user, follow, course, lesson, enrollment, quiz, post, dashboard)
├── services/      business rules (auth, courses, lessons, enrollment, quiz, dashboard, users, posts); call repositories
├── graphql/
│   ├── typeDefs/    schema per module (auth, course, lesson, enrollment, quiz, dashboard, post, social)
│   ├── resolvers/   thin resolvers: guard → validate → call a service
│   ├── validation/  input validation with friendly per-field messages
│   ├── loaders.js   per-request DataLoaders (batch lookups, avoid N+1)
│   ├── guards.js    requireAuth / requireAdmin / requireStudent / requireEnrollment / requireCourseAccess
│   ├── context.js   reads the JWT, loads the user, creates loaders
│   ├── errors.js    maps errors to GraphQL errors (code, status, field errors)
│   ├── scalars.js   DateTime scalar
│   └── index.js     creates the Apollo server and Express middleware
├── middlewares/   errorHandler (health route / malformed JSON)
├── utils/         ApiError, normalizeError, generateToken, case (camelKeys), uuid, sql (safe ILIKE, updateRow), pagination
├── seed/          seed.js (logic) + seedData.js (sample content)
├── tests/         db/ (SQL tests), repositories/, helpers/ (setup, rollback), smoke.test.js (API)
├── app.js         Express app factory
└── server.js      entry point
```

**Conventions**
- Request flow: `resolver → guard → validation → service → repository → SQL / PL/pgSQL`.
- Resolvers only translate GraphQL ⇄ service calls. Services hold business rules (404s, hashing, response shaping) and never contain SQL.
- Repositories (`src/repositories/`) are the only code that runs SQL; they hold no business rules. Use `withTransaction(fn)` from `config/db.js` when several statements must be atomic.
- Business rules that must always hold live in the database (constraints, triggers, functions).
- Always use parameterised queries; dynamic UPDATEs go through the column whitelist in `utils/sql.js`.
- Enums/limits come from `constants/`, never hard-coded strings.

## Data model
| Table | Notes |
|---|---|
| `users` | UUID id, `email` unique (lower-cased by trigger), unique `username` (auto-generated, 3-20 `[a-z0-9_]`), bcrypt hash, role, bio |
| `courses` | instructor FK, searchable, level enum |
| `lessons` | belongs to course, ordered |
| `enrollments` | `UNIQUE(student_id, course_id)`, status kept in sync by triggers |
| `lesson_progress` | one row per completed lesson; progress is computed in view `v_enrollment_progress` |
| `quizzes` / `quiz_questions` | one quiz per course; `CHECK correct_index < cardinality(options)` |
| `quiz_attempts` | score, total, percentage, passed |
| `posts` | optional course tag (`ON DELETE SET NULL`), `likes_count` / `comments_count` via triggers |
| `comments` | belong to a post; `parent_id` makes replies (up to 4 levels, enforced in SQL) |
| `post_likes` | composite PK (post, user) |
| `follows` | composite PK, `CHECK follower_id <> followee_id` |
| `hashtags` / `post_hashtags` | lower-case unique tags and the post ⇄ tag link (filled by a trigger from `#tags` in the text) |
| `post_mentions` / `comment_mentions` | who is `@mentioned` (filled by triggers; e-mail addresses are ignored) |

### PL/pgSQL functions
`enroll_student`, `complete_lesson`, `upsert_quiz`, `submit_quiz`, `create_post`, `add_comment` (optional parent), `delete_post`, `delete_comment`, `toggle_like`, `toggle_follow`, `get_feed`, `get_mentions`, `trending_hashtags`, `suggest_users`, `comment_thread` (recursive CTE), plus helpers (`course_progress`, `refresh_enrollment_status`, `post_rows`, `generate_username`, `extract_tags`, `extract_mentions`).

They signal errors with custom SQLSTATE codes, mapped by `utils/normalizeError.js`:

| SQLSTATE | HTTP-like | Meaning |
|---|---|---|
| `EC400` | 400 | Bad request |
| `EC403` | 403 | Forbidden (e.g. not enrolled) |
| `EC404` | 404 | Not found |
| `EC409` | 409 | Conflict (e.g. already enrolled) |
| `23505` / `23503` / `23502` / `23514` | 409 / 404 / 400 / 400 | unique / foreign key / not null / check violations |

## API reference
Send `Authorization: Bearer <token>` for protected operations (the token comes from `login` / `register`). All ids are UUIDs (`id`).

### Queries
| Operation | Access | Description |
|---|---|---|
| `me` | any user | Current user |
| `courses(search, category, level, page, limit)` | public | List / search courses |
| `course(id)` | public | Course details |
| `lessons(courseId)` | enrolled / admin | List lessons |
| `enrollmentStatus(courseId)` | student | Am I enrolled? |
| `myEnrollments` | student | My enrollments + progress |
| `quiz(courseId)` | enrolled / admin | Get quiz (`correctIndex` only for admin) |
| `myAttempts(courseId)` | enrolled student | My quiz attempts |
| `studentDashboard` / `adminDashboard` | student / admin | Dashboard data |
| `posts(courseId, authorId, tag, page, limit)` / `post(id)` | logged in | Discussion posts (`tag` filters by hashtag) |
| `mentions(page, limit)` | logged in | Posts where I am @mentioned |
| `trendingTags(limit)` | logged in | Most used hashtags of the last 7 days |
| `suggestedUsers(limit)` | logged in | People you may know (friends of friends, then newest) |
| `feed(page, limit)` | logged in | Posts from people I follow |
| `comments(postId)` | logged in | Comments as a tree in display order (`depth`, `parentId`) |
| `user(id)` / `users(search, page, limit)` | logged in | Profiles (`email` only for self/admin) |
| `followers(userId, ...)` / `following(userId, ...)` | logged in | Connections |

### Mutations
| Operation | Access | Description |
|---|---|---|
| `register(input)` / `login(input)` | public | Returns JWT |
| `updateProfile(input)` | logged in | Name, username and bio |
| `createCourse` / `updateCourse` / `deleteCourse` | admin | Manage courses (delete cascades) |
| `createLesson` / `updateLesson` / `deleteLesson` | admin | Manage lessons |
| `enroll(courseId)` | student | Enroll (409 if already) |
| `completeLesson(courseId, lessonId)` | enrolled student | Mark complete |
| `saveQuiz` / `deleteQuiz` | admin | Create/replace or delete the quiz |
| `submitQuiz(courseId, answers)` | enrolled student | `answers: [0,2,1]` → score |
| `createPost(input)` | logged in | Course tag needs enrollment (or admin) |
| `deletePost(id)` / `deleteComment(id)` | author / admin | Remove content |
| `addComment(postId, body, parentId)` | logged in | Comment, or a reply when `parentId` is set |
| `toggleLike(postId)` | logged in | Like / unlike |
| `toggleFollow(userId)` | logged in | Follow / unfollow (not yourself) |

### Example
```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation($input: LoginInput!){ login(input:$input){ token user{ name role } } }",
       "variables":{"input":{"email":"admin@lms.com","password":"Admin@123"}}}'
```

## Quiz scoring
`score` = number of answers equal to `correct_index`; `percentage = round(score / total × 100)`; `passed = percentage >= passing_score`. Grading runs inside the `submit_quiz()` PL/pgSQL function, and the submission is rejected (EC400) if the number of answers differs from the number of questions.
