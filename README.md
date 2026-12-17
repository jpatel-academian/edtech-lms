# 🎓 EduConnect – Learning & Discussion Platform

EduConnect is an EdTech platform where **learners** browse and enroll in courses, study lessons, take MCQ quizzes, track progress, join discussions, like posts and follow other learners. **Admins** manage courses, lessons and quizzes.

**Stack:** JavaScript (ES6+) · React (Vite) · React Router · Apollo Client · Tailwind CSS · Node.js · Express · **GraphQL (Apollo Server)** · **PostgreSQL** (SQL + PL/pgSQL) · JWT · Redux Toolkit

---

## Features

| Module | What it does |
|---|---|
| Authentication | Register, login, JWT, role-based access (`admin` / `student`) |
| Courses | Admin add / edit / delete; everyone can search and view |
| Enrollment | Learners enroll (no duplicates) |
| Learning | Lessons visible only to enrolled learners; mark complete; progress % |
| Quiz | Admin builds MCQ quizzes; the database scores submissions |
| Dashboard | Enrolled / completed courses, quiz scores, average progress |
| Discussions | Posts and comments; a post can be tagged to a course (needs enrollment or admin) |
| Likes | Like / unlike posts (counts kept by triggers) |
| Follow | Follow learners; personal feed of people you follow; profiles; "people you may know" |
| Hashtags | `#tags` in posts are parsed by a trigger; filter by tag; trending tags |
| Mentions | `@username` in posts and comments; a Mentions tab shows where you were mentioned |
| Threads | Replies to comments up to 4 levels, built with a recursive query |

### Mandatory validations and where they live

| # | Requirement | Implementation |
|---|---|---|
| 1 | No duplicate registration | `UNIQUE(email)` (lower-cased by a trigger) + 409 — `authService.js`, `004_triggers.sql` |
| 2 | Validate login | bcrypt compare, generic 401 — `authService.js` |
| 3 | Admin-only features | `requireAdmin` / `requireStudent` in `server/src/graphql/guards.js`; client `ProtectedRoute` |
| 4 | No duplicate enrollment | `UNIQUE(student_id, course_id)` + `enroll_student()` (EC409) |
| 5 | Mandatory fields | `NOT NULL` / `CHECK` constraints, validators in `server/src/graphql/validation`, client checks in `client/src/utils/validators.js` |
| 6 | Lesson access control | `requireEnrollment` guard; `complete_lesson()` re-checks in SQL |
| 7 | Correct quiz scoring | `submit_quiz()` PL/pgSQL function (`correct_index` is never sent to students) |
| 8 | Meaningful API errors | PL/pgSQL `RAISE ... ERRCODE` (EC400/403/404/409) → `normalizeError` → GraphQL `formatError` → toasts on the client |

---

## Project structure

```
EdTechLMS/
├── client/        React + Vite + Tailwind + Apollo Client   (see client/README.md)
├── server/        Express + GraphQL API + PostgreSQL        (see server/README.md)
├── docker-compose.yml   PostgreSQL container (npm run db:up)
├── package.json   root helper scripts
└── README.md
```

---

## Getting started

### Prerequisites
- Node.js 18+ (tested on 22)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and **running**. It runs PostgreSQL, so nothing is installed locally.

Only **PostgreSQL runs in Docker**. The API and the React app run on your machine, so code changes reload automatically.

### Step by step (fresh start)
```bash
# 1. Go to the project root
cd EdTechLMS

# 2. Install dependencies for server + client (first time only)
npm run install:all

# 3. Create the env files (first time only)
cp server/.env.example server/.env
cp client/.env.example client/.env

# 4. Start PostgreSQL in Docker (waits until it is ready; data is kept between runs)
npm run db:up

# 5. Create the database, tables, functions and demo data
npm run seed          # creates the database if missing, runs migrations, loads demo data

# 6. Start the API  ->  http://localhost:5000   (keep this terminal open)
npm run server
```
Then, in a **second terminal**:
```bash
# 7. Start the UI  ->  http://localhost:5173
npm run client
```

Code changes reload automatically (nodemon for the API, Vite for the UI).

### View the data
Open **pgAdmin** and register a server: host `localhost`, port `5432`, user `postgres`, password `postgres`. Then browse `educonnect` → Schemas → public → Tables.

### Demo accounts (after `npm run seed`)
| Role | Email | Password | Username |
|---|---|---|---|
| Admin | `admin@lms.com` | `Admin@123` | `@admin` |
| Student | `student@lms.com` | `Student@123` | `@student` |
| Student | `priya@lms.com` | `Student@123` | `@priya` |
| Student | `rahul@lms.com` | `Student@123` | `@rahul` |

> Public registration always creates **students**. Admins are created only by the seed script.

### Root scripts
| Command | Purpose |
|---|---|
| `npm run install:all` | Install server and client dependencies |
| `npm run db:up` / `db:down` | Start / stop the PostgreSQL container (data is kept) |
| `npm run db:wipe` | Stop the container and **delete its data volume** |
| `npm run db:create` | Create the database if it does not exist |
| `npm run db:migrate` | Apply new SQL migrations (schema, views, functions, triggers) |
| `npm run db:reset -- --force` | Drop everything and re-apply migrations (**deletes all data**; `--force` is required) |
| `npm run seed` | Reset data and load demo content |
| `npm run server` | API with auto-restart (nodemon) |
| `npm run client` | UI with hot reload (Vite) |

### Troubleshooting
| Problem | Fix |
|---|---|
| `ECONNREFUSED 127.0.0.1:5432` | The database container is not running. Start Docker Desktop, then `npm run db:up`. |
| `Cannot connect to the Docker daemon` | Docker Desktop is not started. |
| Port 5432 already in use | Another Postgres uses it; stop that one, or change the left side of `127.0.0.1:5432:5432` in `docker-compose.yml` and the port in `DATABASE_URL`. |
| `password authentication failed` | Fix the user/password in `DATABASE_URL` (`server/.env`). |
| `EADDRINUSE` on port 5000 / 5173 | Another process uses the port. Stop it, or change `PORT` in `server/.env` (and `VITE_API_URL` in `client/.env`). |
| UI shows "Cannot reach the server" | The API is not running (`npm run server`) or `VITE_API_URL` is wrong. |
| Changed `.env` but nothing happened | Restart the API / UI; env files are read at startup. |
| Want a clean database | `npm run seed` (reloads demo data), or `npm run db:wipe` + `npm run db:up` + `npm run seed` for a brand-new database. |

---

## Testing

Tests use Node's built-in runner (`node --test`) and run against a separate `<database>_test` database (created automatically, e.g. `educonnect_test`), so your dev data is never touched. PostgreSQL must be running (`npm run db:up`):

```bash
cd server
npm test            # everything (54 tests)
npm run test:db     # database only: constraints, triggers, PL/pgSQL functions
npm run test:repo   # repositories against the seeded database
npm run test:api    # end-to-end GraphQL checks (every mandatory validation, social features)
```

Database tests run inside a transaction that is rolled back, so each test starts clean.

---

## Suggested demo flow
1. Login as **admin** → create a course → add lessons → build a quiz.
2. Register a new **student** → search the course → enroll (try twice to see the 409 message).
3. Open lessons → mark complete → watch progress rise → take the quiz → view the dashboard.
4. Open **Community** → write a post (tag a course you are enrolled in) → like and comment.
5. Open **People** → follow a learner → check your **Feed**.
6. Write a post with `#react` and `@priya` → click the tag, check Trending tags, then log in as `priya@lms.com` and open Feed → Mentions.
7. Reply to a comment to see the nested thread.

## Design decisions
- **PostgreSQL first:** rules live next to the data — constraints, triggers and PL/pgSQL functions (`enroll_student`, `submit_quiz`, `toggle_like`, …) — so they hold no matter which client calls them.
- **GraphQL API** with one `/graphql` endpoint. Resolvers stay thin (`guard → validate → service`); services hold the business rules; **repositories** (Repository pattern) are the only code that runs SQL. DataLoaders batch per-request lookups.
- **Progress is computed** from `lesson_progress` (view `v_enrollment_progress`), never stored, so adding/removing lessons can't leave stale data.
- **Redux (small demo):** a `recentCourses` slice powers the "Recently viewed" strip, with a logger middleware. Auth stays on Context; server data uses Apollo Client.
- **Security:** hashed passwords, JWT, helmet, CORS allow-list, role never accepted from client input, answers hidden from students, emails visible only to the owner/admin.
