import bcrypt from 'bcryptjs';
import { closeDB, many, one, pool } from '../config/db.js';
import env from '../config/env.js';
import { BCRYPT_SALT_ROUNDS, ROLES } from '../constants/index.js';
import { ensureDatabase, migrate } from '../db/migrate.js';
import { ADMIN, CATALOG, ENROLLMENTS, FOLLOWS, LEARNERS, POSTS, STUDENT } from './seedData.js';

/** Insert users and return `email -> id`. */
const createUsers = async () => {
  const people = [{ ...ADMIN, role: ROLES.ADMIN }, STUDENT, ...LEARNERS];
  const ids = new Map();
  for (const { name, username, email, password, bio = '', role = ROLES.STUDENT } of people) {
    const hash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const row = await one(
      'INSERT INTO users (name, username, email, password_hash, role, bio) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [name, username, email, hash, role, bio]
    );
    ids.set(email, row.id);
  }
  return ids;
};

/** Insert one course with its lessons, then its quiz through `upsert_quiz()`. Returns `title -> id`. */
const createCourse = async (item, instructorId) => {
  const { id } = await one(
    'INSERT INTO courses (title, description, category, level, instructor_id) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [item.title, item.description, item.category, item.level, instructorId]
  );
  for (const [i, title] of item.lessons.entries()) {
    await pool.query('INSERT INTO lessons (course_id, title, content, position) VALUES ($1, $2, $3, $4)', [
      id, title, `Welcome to "${title}". This lesson covers the key concepts with examples and practice tasks.`, i + 1,
    ]);
  }
  await one('SELECT upsert_quiz($1, $2, 60, $3::jsonb)', [id, `${item.title} Quiz`, JSON.stringify(item.quiz)]);
  return id;
};

const enrollStudents = async (users, courses) => {
  for (const { student, course, completed } of ENROLLMENTS) {
    await one('SELECT * FROM enroll_student($1, $2)', [users.get(student), courses.get(course)]);
    const lessons = await many('SELECT id FROM lessons WHERE course_id = $1 ORDER BY position LIMIT $2', [courses.get(course), completed]);
    for (const lesson of lessons) {
      await one('SELECT * FROM complete_lesson($1, $2, $3)', [users.get(student), courses.get(course), lesson.id]);
    }
  }
};

const createSocial = async (users, courses) => {
  for (const [follower, followee] of FOLLOWS) {
    await one('SELECT * FROM toggle_follow($1, $2)', [users.get(follower), users.get(followee)]);
  }
  for (const post of POSTS) {
    const { id } = await one('SELECT create_post($1, $2, $3, $4) AS id', [
      users.get(post.author), post.title, post.body, post.course ? courses.get(post.course) : null,
    ]);
    for (const email of post.likedBy) await one('SELECT * FROM toggle_like($1, $2)', [users.get(email), id]);
    const commentIds = [];
    for (const [email, body, parent] of post.comments) {
      const row = await one('SELECT add_comment($1, $2, $3, $4) AS id', [users.get(email), id, body, parent === undefined ? null : commentIds[parent]]);
      commentIds.push(row.id);
    }
  }
};

/**
 * Seed an admin, demo learners, courses (lessons + quizzes), enrollments and sample discussion.
 * WARNING: clears existing data. Run with `npm run seed`.
 */
export const seed = async () => {
  await pool.query(
    'TRUNCATE quiz_attempts, quiz_questions, quizzes, lesson_progress, enrollments, lessons, post_likes, comments, posts, follows, courses, users CASCADE'
  );
  const users = await createUsers();
  const courses = new Map();
  for (const item of CATALOG) courses.set(item.title, await createCourse(item, users.get(ADMIN.email)));
  await enrollStudents(users, courses);
  await createSocial(users, courses);
  console.log(`Seed complete -> ${ADMIN.email} / ${ADMIN.password} , ${STUDENT.email} / ${STUDENT.password}`);
};

// Run directly: `node src/seed/seed.js` (creates the database and applies migrations first).
if (process.argv[1]?.endsWith('seed.js')) {
  try {
    await ensureDatabase(env.databaseUrl);
    await migrate(pool);
    await seed();
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    await closeDB();
  }
}
