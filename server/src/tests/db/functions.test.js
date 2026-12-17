/** PL/pgSQL functions: business rules, custom SQLSTATE errors (EC400/403/404/409) and queries. */
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prepareDatabase, pool } from '../helpers/setup.js';
import { rollback, addUser, addCourse, addLesson, addPost, expectError } from '../helpers/tx.js';

before(() => prepareDatabase());
after(() => pool.end());

const row = async (db, sql, params) => (await db.query(sql, params)).rows[0];
const QUESTIONS = JSON.stringify([
  { text: 'Q1', options: ['a', 'b'], correctIndex: 0 },
  { text: 'Q2', options: ['a', 'b', 'c'], correctIndex: 2 },
]);

describe('parsing helpers', () => {
  it('extract_tags: word-start only, lower-case, de-duplicated', async () => {
    const { t } = await row(pool, `SELECT extract_tags('#React #react love C# and a#b, #hooks!') AS t`);
    assert.deepEqual(t, ['hooks', 'react']);
  });

  it('extract_mentions: ignores e-mail addresses', async () => {
    const { m } = await row(pool, `SELECT extract_mentions('hi @Ben and @ann_1, write to x@mail.com') AS m`);
    assert.deepEqual(m, ['ann_1', 'ben']);
  });
});

describe('enrollment', () => {
  it('enroll_student: success, duplicate (EC409), unknown course (EC404), admin (EC403)', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const student = await addUser(db, 'Sam');
      const course = await addCourse(db, admin);
      const enrolled = await row(db, 'SELECT * FROM enroll_student($1, $2)', [student, course]);
      assert.equal(enrolled.status, 'active');
      await expectError(db, 'EC409', 'SELECT enroll_student($1, $2)', [student, course]);
      await expectError(db, 'EC404', 'SELECT enroll_student($1, $2)', [student, '00000000-0000-0000-0000-000000000000']);
      await expectError(db, 'EC403', 'SELECT enroll_student($1, $2)', [admin, course]);
    }));

  it('complete_lesson: needs enrollment (EC403), right course (EC404), is idempotent, reports progress', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const student = await addUser(db, 'Sam');
      const course = await addCourse(db, admin);
      const other = await addCourse(db, admin, 'Other');
      const l1 = await addLesson(db, course, 1);
      await addLesson(db, course, 2);
      const foreign = await addLesson(db, other, 1);

      await expectError(db, 'EC403', 'SELECT * FROM complete_lesson($1, $2, $3)', [student, course, l1]);
      await db.query('SELECT enroll_student($1, $2)', [student, course]);
      await expectError(db, 'EC404', 'SELECT * FROM complete_lesson($1, $2, $3)', [student, course, foreign]);

      const first = await row(db, 'SELECT * FROM complete_lesson($1, $2, $3)', [student, course, l1]);
      const again = await row(db, 'SELECT * FROM complete_lesson($1, $2, $3)', [student, course, l1]);
      assert.equal(first.progress, 50);
      assert.equal(again.progress, 50);
      assert.deepEqual(first.completed_lessons, [l1]);
    }));
});

describe('quiz', () => {
  it('upsert_quiz + submit_quiz: scores on the server, validates answers', () =>
    rollback(async (db) => {
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const student = await addUser(db, 'Sam');
      const course = await addCourse(db, admin);
      await db.query('SELECT upsert_quiz($1, $2, $3, $4::jsonb)', [course, 'Quiz', 50, QUESTIONS]);
      await db.query('SELECT enroll_student($1, $2)', [student, course]);

      const perfect = await row(db, 'SELECT * FROM submit_quiz($1, $2, $3::int[])', [student, course, [0, 2]]);
      assert.deepEqual([perfect.final_score, perfect.total_questions, perfect.percent, perfect.is_passed], [2, 2, 100, true]);
      const half = await row(db, 'SELECT * FROM submit_quiz($1, $2, $3::int[])', [student, course, [0, 0]]);
      assert.deepEqual([half.final_score, half.percent, half.is_passed], [1, 50, true]);
      const none = await row(db, 'SELECT * FROM submit_quiz($1, $2, $3::int[])', [student, course, [1, 0]]);
      assert.deepEqual([none.final_score, none.is_passed], [0, false]);
      await expectError(db, 'EC400', 'SELECT * FROM submit_quiz($1, $2, $3::int[])', [student, course, [0]]); // wrong length
      await expectError(db, 'EC404', 'SELECT * FROM submit_quiz($1, $2, $3::int[])', [student, '00000000-0000-0000-0000-000000000000', [0]]); // no such quiz
    }));
});

describe('social', () => {
  it('toggle_like flips and counts; toggle_follow blocks self-follow (EC400)', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const b = await addUser(db, 'Ben');
      const post = await addPost(db, a);
      const on = await row(db, 'SELECT * FROM toggle_like($1, $2)', [b, post]);
      assert.deepEqual([on.liked, on.total], [true, 1]);
      const off = await row(db, 'SELECT * FROM toggle_like($1, $2)', [b, post]);
      assert.deepEqual([off.liked, off.total], [false, 0]);

      const f = await row(db, 'SELECT * FROM toggle_follow($1, $2)', [a, b]);
      assert.equal(f.following, true);
      await expectError(db, 'EC400', 'SELECT * FROM toggle_follow($1, $1)', [a]);
    }));

  it('delete_post / delete_comment: only the author or an admin (EC403)', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const b = await addUser(db, 'Ben');
      const admin = await addUser(db, 'Admin', { role: 'admin' });
      const post = await addPost(db, a);
      const comment = (await row(db, 'SELECT add_comment($1, $2, $3) AS id', [a, post, 'hi'])).id;
      await expectError(db, 'EC403', 'SELECT delete_post($1, $2)', [b, post]);
      await expectError(db, 'EC403', 'SELECT delete_comment($1, $2)', [b, comment]);
      await db.query('SELECT delete_comment($1, $2)', [admin, comment]);
      await db.query('SELECT delete_post($1, $2)', [a, post]);
      assert.equal((await db.query('SELECT 1 FROM posts WHERE id = $1', [post])).rowCount, 0);
    }));

  it('get_feed: own posts and people I follow, newest first', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const b = await addUser(db, 'Ben');
      const c = await addUser(db, 'Cat');
      await addPost(db, b, 'from ben', 'Ben post');
      await addPost(db, c, 'from cat', 'Cat post');
      const mine = await addPost(db, a, 'from ann', 'Ann post');
      await db.query('SELECT toggle_follow($1, $2)', [a, b]);
      const feed = (await db.query('SELECT title FROM get_feed($1, 10, 0)', [a])).rows.map((r) => r.title);
      assert.equal(feed.length, 2);
      assert.ok(feed.includes('Ann post') && feed.includes('Ben post') && !feed.includes('Cat post'));
      assert.ok(mine);
    }));

  it('trending_hashtags: counts posts per tag', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      await addPost(db, a, 'one #sql #node');
      await addPost(db, a, 'two #sql');
      const trending = (await db.query('SELECT tag, posts_count FROM trending_hashtags(5, 7)')).rows;
      assert.deepEqual(trending[0], { tag: 'sql', posts_count: 2 });
      assert.equal(trending[1].tag, 'node');
    }));

  it('get_mentions: posts that mention the viewer', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const b = await addUser(db, 'Ben'); // @ben
      await addPost(db, a, 'hey @ben look', 'Mentions Ben');
      await addPost(db, a, 'nothing here', 'No mention');
      const rows = (await db.query('SELECT title FROM get_mentions($1, 10, 0)', [b])).rows;
      assert.deepEqual(rows.map((r) => r.title), ['Mentions Ben']);
    }));

  it('suggest_users: friends of friends first, never yourself or people already followed', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const b = await addUser(db, 'Ben');
      const c = await addUser(db, 'Cat');
      const d = await addUser(db, 'Dan');
      await db.query('SELECT toggle_follow($1, $2)', [a, b]); // Ann -> Ben
      await db.query('SELECT toggle_follow($1, $2)', [b, c]); // Ben -> Cat, so Cat is a friend of a friend
      const rows = (await db.query('SELECT user_id, mutual FROM suggest_users($1, 5)', [a])).rows;
      assert.equal(rows[0].user_id, c);
      assert.equal(rows[0].mutual, 1);
      const ids = rows.map((r) => r.user_id);
      assert.ok(ids.includes(d) && !ids.includes(a) && !ids.includes(b));
    }));
});

describe('threaded comments (recursive CTE)', () => {
  it('comment_thread returns the tree in display order with depth', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const post = await addPost(db, a);
      let tick = 0; // now() is frozen inside a transaction, so give each comment its own timestamp
      const add = async (body, parent = null) => {
        const { id } = await row(db, 'SELECT add_comment($1, $2, $3, $4) AS id', [a, post, body, parent]);
        await db.query(`UPDATE comments SET created_at = now() + $2 * interval '1 second' WHERE id = $1`, [id, ++tick]);
        return id;
      };
      const root = await add('root');
      const reply = await add('reply', root);
      await add('deep', reply);
      await add('second root');
      const thread = (await db.query('SELECT body, depth FROM comment_thread($1)', [post])).rows;
      assert.deepEqual(thread.map((t) => `${t.depth}:${t.body}`), ['0:root', '1:reply', '2:deep', '0:second root']);
    }));

  it('add_comment: depth limit (EC400), other post (EC400), missing parent (EC404), cascade delete', () =>
    rollback(async (db) => {
      const a = await addUser(db, 'Ann');
      const post = await addPost(db, a);
      const otherPost = await addPost(db, a, 'other', 'Other');
      const add = async (parent) => (await row(db, `SELECT add_comment($1, $2, 'c', $3) AS id`, [a, post, parent])).id;

      let id = await add(null);
      const root = id;
      for (let level = 1; level < 4; level++) id = await add(id); // levels 1-4 are allowed
      await expectError(db, 'EC400', `SELECT add_comment($1, $2, 'c', $3)`, [a, post, id]);
      await expectError(db, 'EC400', `SELECT add_comment($1, $2, 'c', $3)`, [a, otherPost, root]);
      await expectError(db, 'EC404', `SELECT add_comment($1, $2, 'c', $3)`, [a, post, '00000000-0000-0000-0000-000000000000']);
      await expectError(db, 'EC404', `SELECT add_comment($1, $2, 'c')`, [a, '00000000-0000-0000-0000-000000000000']);

      await db.query('DELETE FROM comments WHERE id = $1', [root]); // replies go with it
      assert.equal((await row(db, 'SELECT comments_count AS n FROM posts WHERE id = $1', [post])).n, 0);
    }));
});
