/** Repositories against the seeded test database: row shapes (camelCase), paging, empty results and SQL-side errors. */
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prepareDatabase, pool } from '../helpers/setup.js';
import * as users from '../../repositories/userRepository.js';
import * as courses from '../../repositories/courseRepository.js';
import * as enrollments from '../../repositories/enrollmentRepository.js';
import * as follows from '../../repositories/followRepository.js';
import * as posts from '../../repositories/postRepository.js';
import * as quizzes from '../../repositories/quizRepository.js';

const NONE = '00000000-0000-0000-0000-000000000000';
let student; let admin; let priya; let courseId;

before(async () => {
  await prepareDatabase({ seeded: true });
  const find = async (email) => (await users.findByEmailWithHash(email));
  student = await find('student@lms.com');
  admin = await find('admin@lms.com');
  priya = await find('priya@lms.com');
  courseId = (await courses.list({ pattern: null, category: null, level: null, limit: 1, offset: 0 }))[0].id;
});
after(() => pool.end());

describe('userRepository', () => {
  it('finds by e-mail ignoring case and spaces, and returns camelCase keys', async () => {
    const u = await users.findByEmailWithHash('  STUDENT@LMS.COM ');
    assert.equal(u.username, 'student');
    assert.ok(u.passwordHash && u.createdAt);
  });

  it('returns null for an unknown user', async () => {
    assert.equal(await users.findById(NONE), null);
    assert.deepEqual(await users.findByIds([NONE]), []);
  });

  it('search pages the results and reports the total', async () => {
    const page = await users.search({ pattern: null, limit: 2, offset: 0 });
    assert.equal(page.length, 2);
    assert.equal(page[0].total, 4);
    assert.deepEqual(await users.search({ pattern: null, limit: 2, offset: 100 }), []);
    const byHandle = await users.search({ pattern: '%priya%', limit: 5, offset: 0 });
    assert.equal(byHandle.length, 1);
  });

  it('create stores a student and a duplicate e-mail raises 23505', async () => {
    const created = await users.create({ name: 'Repo Test', email: 'Repo@Test.com', passwordHash: 'x' });
    assert.equal(created.role, 'student');
    assert.equal(created.email, 'repo@test.com');
    await assert.rejects(users.create({ name: 'Repo Two', email: 'repo@test.com', passwordHash: 'x' }), { code: '23505' });
  });

  it('updateProfile changes only the given fields', async () => {
    await users.updateProfile(student.id, { bio: 'Updated bio' });
    const after = await users.findById(student.id);
    assert.equal(after.bio, 'Updated bio');
    assert.equal(after.name, 'Demo Student');
  });

  it('suggest returns users with a mutual count, never the viewer', async () => {
    const list = await users.suggest(student.id, 5);
    assert.ok(list.every((u) => u.id !== student.id && typeof u.mutualCount === 'number'));
  });
});

describe('courseRepository', () => {
  it('list returns instructorName, lessonCount and total', async () => {
    const [first] = await courses.list({ pattern: null, category: null, level: null, limit: 10, offset: 0 });
    assert.ok(first.instructorName && first.lessonCount >= 0 && first.total >= 1);
  });

  it('list filters by search text and level; no match gives an empty array', async () => {
    const hits = await courses.list({ pattern: '%react%', category: null, level: null, limit: 10, offset: 0 });
    assert.ok(hits.length >= 1 && hits.every((c) => /react/i.test(`${c.title} ${c.description} ${c.category}`)));
    assert.deepEqual(await courses.list({ pattern: '%zzzz-no-match%', category: null, level: null, limit: 10, offset: 0 }), []);
    const advanced = await courses.list({ pattern: null, category: null, level: 'Advanced', limit: 10, offset: 0 });
    assert.ok(advanced.every((c) => c.level === 'Advanced'));
  });

  it('insert, update, exists and remove', async () => {
    const id = await courses.insert({ title: 'Repo Course', description: 'd', category: 'Test' }, admin.id);
    assert.equal(await courses.exists(id), true);
    assert.equal((await courses.findById(id)).level, 'Beginner');
    await courses.update(id, { level: 'Advanced' });
    assert.equal((await courses.findById(id)).level, 'Advanced');
    assert.deepEqual(await courses.remove(id), { id });
    assert.equal(await courses.exists(id), false);
    assert.equal(await courses.remove(id), null);
  });

  it('batch helpers (lessonCounts, withQuiz) answer for many courses in one query', async () => {
    const counts = await courses.lessonCounts([courseId]);
    assert.equal(counts.length, 1);
    assert.ok(counts[0].n > 0);
    assert.ok(Array.isArray(await courses.withQuiz([courseId])));
  });
});

describe('enrollmentRepository', () => {
  it('enroll then status, listByStudent shows progress; a second enroll raises EC409', async () => {
    const id = await courses.insert({ title: 'Enroll Me', description: 'd', category: 'Test' }, admin.id);
    assert.deepEqual(await enrollments.status(priya.id, id), { enrolled: false });
    await enrollments.enroll(priya.id, id);
    assert.deepEqual(await enrollments.status(priya.id, id), { enrolled: true });
    await assert.rejects(enrollments.enroll(priya.id, id), { code: 'EC409' });
    const mine = await enrollments.listByStudent(priya.id);
    assert.ok(mine.some((e) => e.courseId === id && e.progress === 0));
  });

  it('listByStudent is empty for a user with no enrollments', async () => {
    assert.deepEqual(await enrollments.listByStudent(NONE), []);
  });

  it('completeLesson rejects a lesson from another course (EC404)', async () => {
    await assert.rejects(enrollments.completeLesson(student.id, courseId, NONE), { code: 'EC404' });
  });
});

describe('followRepository', () => {
  it('toggle follows then unfollows; counts come from statsForUsers', async () => {
    const on = await follows.toggle(admin.id, priya.id);
    const before = (await follows.statsForUsers([priya.id], admin.id))[0];
    assert.equal(on.following, true);
    assert.equal(before.isFollowing, true);
    assert.equal((await follows.toggle(admin.id, priya.id)).following, false);
    const after = (await follows.statsForUsers([priya.id], admin.id))[0];
    assert.equal(after.followersCount, before.followersCount - 1);
  });

  it('listConnections pages followers and following', async () => {
    const followers = await follows.listConnections('followers', priya.id, { limit: 10, offset: 0 });
    assert.ok(followers.length >= 1 && followers[0].total === followers.length);
    assert.deepEqual(await follows.listConnections('following', NONE, { limit: 10, offset: 0 }), []);
  });
});

describe('postRepository', () => {
  it('list filters by tag and findById returns viewer-specific flags', async () => {
    const tagged = await posts.list(student.id, { courseId: null, authorId: null, tag: 'react', limit: 10, offset: 0 });
    assert.ok(tagged.length >= 2);
    const one = await posts.findById(student.id, tagged[0].id);
    assert.equal(typeof one.likedByMe, 'boolean');
    assert.equal(await posts.findById(student.id, NONE), null);
  });

  it('trendingTags ranks by number of posts', async () => {
    const [top] = await posts.trendingTags(5, 30);
    assert.deepEqual(top, { tag: 'react', postsCount: 2 });
  });

  it('create, comment as a reply, thread order, and delete cascades', async () => {
    const id = await posts.create(student.id, { title: 'Repo post', body: 'About #repos', courseId: null });
    const root = await posts.addComment(student.id, id, 'root', null);
    await posts.addComment(priya.id, id, 'reply', root);
    const thread = await posts.listComments(id);
    assert.deepEqual(thread.map((c) => c.depth), [0, 1]);
    assert.equal((await posts.findById(student.id, id)).commentsCount, 2);
    await posts.remove(student.id, id);
    assert.equal(await posts.exists(id), false);
  });

  it('batch helpers return rows for many posts at once', async () => {
    const [p] = await posts.list(student.id, { courseId: null, authorId: null, tag: 'react', limit: 1, offset: 0 });
    const tags = await posts.tagsForPosts([p.id]);
    assert.ok(tags.length >= 1);
    assert.deepEqual(await posts.tagsForPosts([NONE]), []);
  });
});

describe('quizRepository', () => {
  it('upsert replaces the quiz; listQuestions hides answers unless asked', async () => {
    const id = await courses.insert({ title: 'Quiz Course', description: 'd', category: 'Test' }, admin.id);
    assert.equal(await quizzes.findByCourse(id), null);
    await quizzes.upsert(id, { title: 'T', passingScore: 50, questions: [{ text: 'Q', options: ['a', 'b'], correctIndex: 1 }] });
    const quiz = await quizzes.findByCourse(id);
    const hidden = await quizzes.listQuestions(quiz.id);
    const shown = await quizzes.listQuestions(quiz.id, true);
    assert.equal(hidden[0].correctIndex, undefined);
    assert.equal(shown[0].correctIndex, 1);
    assert.deepEqual(await quizzes.remove(id), { id: quiz.id });
  });
});
