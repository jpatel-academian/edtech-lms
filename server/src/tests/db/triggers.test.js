/** Triggers: automatic behaviour the database performs on its own. */
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prepareDatabase, pool } from '../helpers/setup.js';
import { rollback, addUser, addCourse, addLesson, addPost } from '../helpers/tx.js';

before(() => prepareDatabase());
after(() => pool.end());

const row = async (db, sql, params) => (await db.query(sql, params)).rows[0];

describe('triggers', () => {
  it('lower-cases and trims emails', () =>
    rollback(async (db) => {
      const id = await addUser(db, 'Sam', { email: '  Sam@X.COM ' });
      assert.equal((await row(db, 'SELECT email FROM users WHERE id = $1', [id])).email, 'sam@x.com');
    }));

  it('generates unique usernames from the name', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Priya Sharma', { email: 'p1@x.com' });
      const b = await addUser(db, 'Priya Sharma', { email: 'p2@x.com' });
      const c = await addUser(db, '!!', { email: 'p3@x.com' });
      const name = async (id) => (await row(db, 'SELECT username FROM users WHERE id = $1', [id])).username;
      assert.equal(await name(a), 'priya_sharma');
      assert.equal(await name(b), 'priya_sharma_2');
      assert.equal(await name(c), 'user');
    }));

  it('keeps likes_count in step with post_likes', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const b = await addUser(db, 'Ben');
      const post = await addPost(db, a);
      const likes = async () => (await row(db, 'SELECT likes_count FROM posts WHERE id = $1', [post])).likes_count;
      await db.query('INSERT INTO post_likes VALUES ($1, $2)', [post, a]);
      await db.query('INSERT INTO post_likes VALUES ($1, $2)', [post, b]);
      assert.equal(await likes(), 2);
      await db.query('DELETE FROM post_likes WHERE user_id = $1', [a]);
      assert.equal(await likes(), 1);
    }));

  it('keeps comments_count in step with comments', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const post = await addPost(db, a);
      const ids = [];
      for (const body of ['one', 'two']) ids.push((await row(db, 'SELECT add_comment($1, $2, $3) AS id', [a, post, body])).id);
      const count = async () => (await row(db, 'SELECT comments_count AS n FROM posts WHERE id = $1', [post])).n;
      assert.equal(await count(), 2);
      await db.query('DELETE FROM comments WHERE id = $1', [ids[0]]);
      assert.equal(await count(), 1);
    }));

  it('touches updated_at when a row changes', () =>
    rollback(async (db) => {
      const { id } = await row(db, `INSERT INTO users (name, email, password_hash, updated_at) VALUES ('Ann', 'a@x.com', 'x', '2000-01-01') RETURNING id`);
      await db.query(`UPDATE users SET bio = 'new' WHERE id = $1`, [id]);
      const { fresh } = await row(db, `SELECT updated_at > '2000-01-01' AS fresh FROM users WHERE id = $1`, [id]);
      assert.equal(fresh, true);
    }));

  it('syncs enrollment status with lesson progress', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const student = await addUser(db, 'Sam');
      const course = await addCourse(db, admin);
      const l1 = await addLesson(db, course, 1);
      const l2 = await addLesson(db, course, 2);
      await db.query('SELECT enroll_student($1, $2)', [student, course]);
      const status = async () => (await row(db, 'SELECT status FROM enrollments WHERE student_id = $1', [student])).status;

      await db.query('INSERT INTO lesson_progress (student_id, lesson_id) VALUES ($1, $2)', [student, l1]);
      assert.equal(await status(), 'active');
      await db.query('INSERT INTO lesson_progress (student_id, lesson_id) VALUES ($1, $2)', [student, l2]);
      assert.equal(await status(), 'completed');

      await addLesson(db, course, 3); // a new lesson reopens the course
      assert.equal(await status(), 'active');
    }));

  it('extracts hashtags and mentions when a post is saved', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      await addUser(db, 'Ben'); // username: ben
      const post = await addPost(db, a, 'Learning #React and #SQL with @ben, mail me a@b.com. C# is not a tag.');
      const tags = (await db.query(`SELECT h.tag FROM post_hashtags ph JOIN hashtags h ON h.id = ph.hashtag_id WHERE ph.post_id = $1 ORDER BY 1`, [post])).rows;
      assert.deepEqual(tags.map((t) => t.tag), ['react', 'sql']);
      assert.equal((await db.query('SELECT 1 FROM post_mentions WHERE post_id = $1', [post])).rowCount, 1);

      await db.query(`UPDATE posts SET body = 'Now only #sql' WHERE id = $1`, [post]); // edits re-sync the links
      assert.equal((await db.query('SELECT 1 FROM post_hashtags WHERE post_id = $1', [post])).rowCount, 1);
      assert.equal((await db.query('SELECT 1 FROM post_mentions WHERE post_id = $1', [post])).rowCount, 0);
    }));
});
