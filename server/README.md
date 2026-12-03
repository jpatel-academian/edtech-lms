# LMS Server (Node.js · Express · MongoDB)

REST API under `/api/v1`. All responses use:
```json
{ "success": true,  "message": "...", "data": {} }
{ "success": false, "message": "...", "errors": [{ "field": "email", "message": "..." }] }
```

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Start with nodemon (auto-restart on save) |
| `npm start` | Start in production mode |
| `npm run seed` | Reset DB with demo admin, student and courses (needs MongoDB running) |
| `npm run test:smoke` | End-to-end API checks on an in-memory MongoDB (`src/tests/smoke.test.js`) |

## Environment (`.env`)
| Variable | Default | Description |
|---|---|---|
| `PORT` | 5000 | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/edtech_lms` | MongoDB connection string |
| `JWT_SECRET` | – | **Change in production** |
| `JWT_EXPIRES_IN` | 7d | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin |

## Folder structure
```
src/
├── config/        env + DB connection
├── constants/     shared enums: ROLES, COURSE_LEVELS, ENROLLMENT_STATUS, limits
├── models/        Mongoose schemas (User, Course, Lesson, Quiz, Enrollment, QuizAttempt)
├── controllers/   thin HTTP handlers (no business logic)
├── services/      business logic (auth, courses, lessons, enrollment, quiz scoring, dashboard)
├── routes/        one router per module, mounted in routes/index.js
│   ├── auth.routes.js · course.routes.js · lesson.routes.js · quiz.routes.js
│   ├── enrollment.routes.js · dashboard.routes.js
│   └── guards.js  reusable adminOnly / studentOnly middleware stacks
├── middlewares/   authenticate, authorize, requireEnrollment, validate, errorHandler
├── validators/    express-validator rules per module (+ common.js for id params)
├── utils/         ApiError, asyncHandler, generateToken, response,
│                  pick (field whitelist), regex (safe search), pagination,
│                  progress (progress/status calculation), user (public shape)
├── seed/          seed.js (logic) + seedData.js (sample content)
├── tests/         smoke.test.js (end-to-end API checks)
├── app.js         Express app factory
└── server.js      entry point
```

**Conventions**
- Request flow: `route → validators → validate → middleware → controller → service → model`.
- Controllers only translate HTTP ⇄ service calls; rules live in services.
- Enums/limits come from `constants/`, never hard-coded strings.
- Reusable helpers go in `utils/` with JSDoc.

## Data model
| Collection | Notes |
|---|---|
| User | `email` unique, password hashed (bcrypt, `select:false`), role `admin`/`student` |
| Course | text-searchable, references instructor |
| Lesson | belongs to course, ordered |
| Quiz | one per course (unique `course`), questions with `correctIndex` (`select:false`) |
| Enrollment | unique `{student, course}`, `completedLessons[]` |
| QuizAttempt | score, total, percentage, passed |

## API reference
Auth header for protected routes: `Authorization: Bearer <token>`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | public | Register a student |
| POST | `/auth/login` | public | Login, returns JWT |
| GET | `/auth/me` | any user | Current user |
| GET | `/courses?search=&category=&level=&page=&limit=` | public | List / search courses |
| GET | `/courses/:courseId` | public | Course details |
| POST | `/courses` | admin | Create course |
| PUT | `/courses/:courseId` | admin | Update course |
| DELETE | `/courses/:courseId` | admin | Delete course (cascades) |
| POST | `/courses/:courseId/enroll` | student | Enroll (409 if already) |
| GET | `/courses/:courseId/enrollment` | student | Am I enrolled? |
| GET | `/enrollments/my` | student | My enrollments + progress |
| GET | `/courses/:courseId/lessons` | enrolled / admin | List lessons |
| POST | `/courses/:courseId/lessons` | admin | Add lesson |
| PUT | `/courses/:courseId/lessons/:lessonId` | admin | Edit lesson |
| DELETE | `/courses/:courseId/lessons/:lessonId` | admin | Delete lesson |
| POST | `/courses/:courseId/lessons/:lessonId/complete` | enrolled student | Mark complete |
| GET | `/courses/:courseId/quiz` | enrolled / admin | Get quiz (answers only for admin) |
| PUT | `/courses/:courseId/quiz` | admin | Create or replace quiz |
| DELETE | `/courses/:courseId/quiz` | admin | Delete quiz |
| POST | `/courses/:courseId/quiz/submit` | enrolled student | Body `{ answers: [0,2,1] }` → score |
| GET | `/courses/:courseId/quiz/attempts` | enrolled student | My attempts |
| GET | `/dashboard/student` | student | Dashboard data |
| GET | `/dashboard/admin` | admin | Overview counters |

### Status codes used
`200/201` success · `400` validation · `401` unauthenticated / bad credentials · `403` forbidden / not enrolled · `404` not found · `409` duplicate (email, enrollment) · `500` unexpected

### Example
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@lms.com","password":"Admin@123"}'
```

## Quiz scoring
`score` = number of answers equal to `correctIndex`; `percentage = round(score / total × 100)`; `passed = percentage >= passingScore`. Grading is implemented in `scoreQuiz()` (`services/quizService.js`) and the submission is rejected if the number of answers differs from the number of questions.
