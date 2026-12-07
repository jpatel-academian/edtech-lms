# 🎓 EdTech Learning Management System (LMS)

A mini LMS where **students** browse courses, enroll, study lessons, take MCQ quizzes and track progress, and **admins/instructors** manage courses, lessons and quizzes.

**Stack:** JavaScript (ES6+) · React 18 (Vite) · Tailwind CSS · Node.js · Express · MongoDB (Mongoose) · JWT

---

## Features

| Module | What it does |
|---|---|
| Authentication | Register, login, JWT, role-based access (`admin` / `student`) |
| Course management | Admin add / edit / delete; everyone can search and view |
| Enrollment | Students browse and enroll (no duplicates) |
| Learning | Lessons are visible only to enrolled students; mark complete; progress % |
| Quiz | Admin builds MCQ quizzes; students submit; server calculates the score |
| Dashboard | Enrolled courses, completed courses, quiz scores, average progress |

### Mandatory validations and where they live

| # | Requirement | Implementation |
|---|---|---|
| 1 | No duplicate registration | unique `email` index + 409 check — `server/src/services/authService.js` |
| 2 | Validate login | bcrypt compare, generic 401 — `authService.js` |
| 3 | Admin-only features | `authenticate` + `authorize('admin')` via `adminOnly` in `server/src/routes/guards.js`; client `ProtectedRoute` |
| 4 | No duplicate enrollment | unique `{student, course}` index + 409 — `enrollmentService.js` |
| 5 | Mandatory fields | `express-validator` rules in `server/src/validators`; client-side checks in `client/src/utils/validators.js` |
| 6 | Lesson access control | `requireEnrollment` middleware — `server/src/middlewares/requireEnrollment.js` |
| 7 | Correct quiz scoring | `scoreQuiz()` in `quizService.js` (server only; `correctIndex` is never sent to students) |
| 8 | Meaningful API errors | `ApiError` + central `errorHandler`; axios interceptor + toasts on client |

---

## Project structure

```
EdTechLMS/
├── client/        React + Vite + Tailwind app      (see client/README.md)
├── server/        Express REST API + MongoDB        (see server/README.md)
├── docker-compose.yml   MongoDB container (npm run db:up)
├── package.json         root helper scripts
└── README.md
```

---

## Getting started

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and **running** (it runs MongoDB, so nothing needs to be installed locally)
- Node.js 18+ (tested on 22)

Only **MongoDB runs in Docker**. The API and the React app run locally, so code changes reload automatically.

### Step by step (fresh start)
```bash
# 1. Go to the project root
cd EdTechLMS

# 2. Start MongoDB in Docker
npm run db:up

# 3. Install dependencies for server + client (first time only)
npm run install:all

# 4. Create the env files (first time only)
cp server/.env.example server/.env
cp client/.env.example client/.env

# 5. Load demo data (admin, student, sample courses)
npm run seed

# 6. Start the API  ->  http://localhost:5000   (keep this terminal open)
npm run server
```
Then, in a **second terminal**:
```bash
# 7. Start the UI  ->  http://localhost:5173
npm run client
```

Code changes are picked up automatically: the API restarts on save (nodemon) and the browser updates instantly (Vite).

Daily use:
```bash
npm run db:up           # start MongoDB (data is kept between runs)
npm run server          # terminal 1
npm run client          # terminal 2
npm run db:down         # stop MongoDB (data is kept)
npm run db:reset        # stop and DELETE all data (then run db:up + seed again)
```

### Demo accounts (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | `admin@lms.com` | `Admin@123` |
| Student | `student@lms.com` | `Student@123` |

> Public registration always creates **students**. Admins are created only by the seed script.

### Root scripts
| Command | Purpose |
|---|---|
| `npm run db:up` / `db:down` / `db:reset` | Start / stop / wipe the MongoDB container |
| `npm run install:all` | Install server and client dependencies |
| `npm run seed` | Reset the database with demo data |
| `npm run server` | API with auto-restart (nodemon) |
| `npm run client` | UI with hot reload (Vite) |

### Troubleshooting
| Problem | Fix |
|---|---|
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running. Open Docker Desktop, then `npm run db:up`. |
| `Cannot connect to the Docker daemon` | Docker Desktop is not started. |
| `EADDRINUSE` on port 5000 / 5173 | Another process uses the port. Stop it, or change `PORT` in `server/.env` (and `VITE_API_URL` in `client/.env`). |
| UI shows "Cannot reach the server" | The API is not running (`npm run server`) or `VITE_API_URL` is wrong. |
| Changed `.env` but nothing happened | Restart the API / UI; env files are read at startup. |
| Want a clean database | `npm run db:reset`, `npm run db:up`, `npm run seed`. |

---

## Testing

An end-to-end API smoke test runs against a temporary in-memory MongoDB, so it needs neither Docker nor your database. It checks every mandatory validation (the first run downloads a MongoDB binary, which takes a minute):

```bash
cd server && npm run test:smoke
```

---

## Suggested demo flow
1. Login as **admin** → create a course → add lessons → build a quiz.
2. Register a new **student** → search the course → enroll (try enrolling twice to see the 409 message).
3. Open lessons → mark complete → watch progress rise → take the quiz → view the dashboard.
4. Try opening `/learn/<courseId>` as a non-enrolled student → access denied message.

## Design decisions
- **Layered backend** (`routes → controllers → services → models`) keeps business rules testable.
- **Progress is computed**, not stored, so adding/removing lessons never leaves stale data.
- **Redux (small demo):** a `recentCourses` slice powers the "Recently viewed" strip, with a custom logger middleware (dev console). Auth stays on Context API; server data stays on `useFetch`.
- **One quiz per course**, unlimited retakes; the best attempt appears on the dashboard.
- **Security:** hashed passwords, JWT, helmet, CORS allow-list, role never accepted from client input, answers hidden from students.
