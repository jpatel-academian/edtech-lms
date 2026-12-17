import assert from 'node:assert/strict';
import { pool } from './setup.js';

/**
 * Run `fn` inside a transaction that is always rolled back, so a test leaves no data behind.
 * @template T
 * @param {(db: import('pg').PoolClient) => Promise<T>} fn
 */
export const rollback = async (fn) => {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    return await fn(db);
  } finally {
    await db.query('ROLLBACK').catch(() => {});
    db.release();
  }
};

/** Insert a user and return its id (usernames and lower-casing come from the triggers). */
export const addUser = async (db, name, { email, role = 'student' } = {}) =>
  (await db.query(`INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, 'x', $3) RETURNING id`,
    [name, email ?? `${name.toLowerCase().replace(/\W+/g, '.')}@t.com`, role])).rows[0].id;

/** Insert a course (owned by `instructorId`) and return its id. */
export const addCourse = async (db, instructorId, title = 'Course') =>
  (await db.query(`INSERT INTO courses (title, description, category, instructor_id) VALUES ($1, 'd', 'c', $2) RETURNING id`,
    [title, instructorId])).rows[0].id;

/** Insert a lesson and return its id. */
export const addLesson = async (db, courseId, position = 1) =>
  (await db.query(`INSERT INTO lessons (course_id, title, content, position) VALUES ($1, 'L', 'c', $2) RETURNING id`,
    [courseId, position])).rows[0].id;

/** Insert a post and return its id. */
export const addPost = async (db, authorId, body = 'hello', title = 'Title') =>
  (await db.query(`INSERT INTO posts (author_id, title, body) VALUES ($1, $2, $3) RETURNING id`, [authorId, title, body])).rows[0].id;

/**
 * Assert that a statement fails with the given SQLSTATE (e.g. '23505', 'EC409').
 * A SAVEPOINT keeps the surrounding transaction usable after the expected error.
 */
export const expectError = async (db, code, sql, params = []) => {
  await db.query('SAVEPOINT expect');
  try {
    await db.query(sql, params);
  } catch (err) {
    await db.query('ROLLBACK TO SAVEPOINT expect');
    assert.equal(err.code, code, `expected SQLSTATE ${code}, got ${err.code}: ${err.message}`);
    return err;
  }
  assert.fail(`expected SQLSTATE ${code}, but the statement succeeded`);
};
