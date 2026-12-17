/** Database rules enforced by constraints (no application code involved). */
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prepareDatabase, pool } from '../helpers/setup.js';
import { rollback, addUser, addCourse, addLesson, addPost, expectError } from '../helpers/tx.js';

before(() => prepareDatabase());
after(() => pool.end());

describe('constraints', () => {
  it('rejects a duplicate email (case-insensitive, via the normalize trigger)', () =>
    rollback(async (db) => {
      await addUser(db, 'Sam', { email: 'sam@x.com' });
      await expectError(db, '23505', `INSERT INTO users (name, email, password_hash) VALUES ('Sam 2', 'SAM@X.COM', 'x')`);
    }));

  it('rejects an invalid username', () =>
    rollback(async (db) => {
      const id = await addUser(db, 'Sam');
      await expectError(db, '23514', `UPDATE users SET username = 'Bad Name!' WHERE id = $1`, [id]);
      await expectError(db, '23514', `UPDATE users SET username = 'ab' WHERE id = $1`, [id]);
    }));

  it('rejects a duplicate username', () =>
    rollback(async (db) => {
      await addUser(db, 'Sam');
      const other = await addUser(db, 'Alex');
      await expectError(db, '23505', `UPDATE users SET username = 'sam' WHERE id = $1`, [other]);
    }));

  it('rejects a too-short name and a long bio', () =>
    rollback(async (db) => {
      await expectError(db, '23514', `INSERT INTO users (name, email, password_hash) VALUES ('A', 'a@x.com', 'x')`);
      const id = await addUser(db, 'Sam');
      await expectError(db, '23514', `UPDATE users SET bio = repeat('x', 301) WHERE id = $1`, [id]);
    }));

  it('rejects a duplicate enrollment', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const student = await addUser(db, 'Sam');
      const course = await addCourse(db, admin);
      await db.query('INSERT INTO enrollments (student_id, course_id) VALUES ($1, $2)', [student, course]);
      await expectError(db, '23505', 'INSERT INTO enrollments (student_id, course_id) VALUES ($1, $2)', [student, course]);
    }));

  it('rejects an empty course title and a blank description', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      await expectError(db, '23514', `INSERT INTO courses (title, description, category, instructor_id) VALUES ('  ', 'd', 'c', $1)`, [admin]);
      await expectError(db, '23514', `INSERT INTO courses (title, description, category, instructor_id) VALUES ('T', ' ', 'c', $1)`, [admin]);
    }));

  it('rejects a quiz question whose correct_index is not one of the options', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const course = await addCourse(db, admin);
      const quiz = (await db.query(`INSERT INTO quizzes (course_id, title) VALUES ($1, 'Q') RETURNING id`, [course])).rows[0].id;
      await expectError(db, '23514', `INSERT INTO quiz_questions (quiz_id, position, text, options, correct_index) VALUES ($1, 1, 'q', ARRAY['a','b'], 2)`, [quiz]);
      await expectError(db, '23514', `INSERT INTO quiz_questions (quiz_id, position, text, options, correct_index) VALUES ($1, 1, 'q', ARRAY['a'], 0)`, [quiz]);
    }));

  it('allows one quiz per course only', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const course = await addCourse(db, admin);
      await db.query(`INSERT INTO quizzes (course_id, title) VALUES ($1, 'Q1')`, [course]);
      await expectError(db, '23505', `INSERT INTO quizzes (course_id, title) VALUES ($1, 'Q2')`, [course]);
    }));

  it('rejects following yourself and following twice', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const b = await addUser(db, 'Ben');
      await expectError(db, '23514', 'INSERT INTO follows (follower_id, followee_id) VALUES ($1, $1)', [a]);
      await db.query('INSERT INTO follows (follower_id, followee_id) VALUES ($1, $2)', [a, b]);
      await expectError(db, '23505', 'INSERT INTO follows (follower_id, followee_id) VALUES ($1, $2)', [a, b]);
    }));

  it('rejects a second like from the same user', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const post = await addPost(db, a);
      await db.query('INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)', [post, a]);
      await expectError(db, '23505', 'INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)', [post, a]);
    }));

  it('rejects foreign keys that point nowhere', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const ghost = '00000000-0000-0000-0000-000000000000';
      await expectError(db, '23503', 'INSERT INTO enrollments (student_id, course_id) VALUES ($1, $2)', [a, ghost]);
      await expectError(db, '23503', 'INSERT INTO comments (post_id, author_id, body) VALUES ($1, $2, $3)', [ghost, a, 'hi']);
    }));

  it('cascades deletes: course -> lessons/enrollments, post -> comments; course delete keeps posts', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const student = await addUser(db, 'Sam');
      const course = await addCourse(db, admin);
      await addLesson(db, course);
      await db.query('INSERT INTO enrollments (student_id, course_id) VALUES ($1, $2)', [student, course]);
      const post = (await db.query(`INSERT INTO posts (author_id, course_id, title, body) VALUES ($1, $2, 't', 'b') RETURNING id`, [student, course])).rows[0].id;
      await db.query(`INSERT INTO comments (post_id, author_id, body) VALUES ($1, $2, 'c')`, [post, student]);

      await db.query('DELETE FROM courses WHERE id = $1', [course]);
      const left = async (sql) => (await db.query(sql, [course])).rowCount;
      assert.equal(await left('SELECT 1 FROM lessons WHERE course_id = $1'), 0);
      assert.equal(await left('SELECT 1 FROM enrollments WHERE course_id = $1'), 0);
      const kept = (await db.query('SELECT course_id FROM posts WHERE id = $1', [post])).rows[0];
      assert.equal(kept.course_id, null, 'post survives with its course tag cleared');

      await db.query('DELETE FROM posts WHERE id = $1', [post]);
      assert.equal((await db.query('SELECT 1 FROM comments WHERE post_id = $1', [post])).rowCount, 0);
    }));

  it('blocks deleting an instructor who still owns courses', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      await addCourse(db, admin);
      await expectError(db, '23503', 'DELETE FROM users WHERE id = $1', [admin]);
    }));
});
