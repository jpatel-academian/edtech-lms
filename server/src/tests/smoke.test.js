/**
 * End-to-end GraphQL smoke test on a throwaway PostgreSQL database (`<db>_test`, or TEST_DATABASE_URL).
 * Run: `npm run test:api`. Verifies every mandatory validation, the PL/pgSQL rules and the social features.
 */
import './testEnv.js';
import assert from 'node:assert/strict';
import env from '../config/env.js';
import { closeDB, pool } from '../config/db.js';
import { createApp } from '../app.js';
import { ensureDatabase, migrate, resetSchema } from '../db/migrate.js';
import { seed } from '../seed/seed.js';

// Safety: tests wipe the schema, so only ever run against a database named *_test.
if (!new URL(env.databaseUrl).pathname.endsWith('_test')) throw new Error('Refusing to run tests on a database not named *_test');
await ensureDatabase(env.databaseUrl);
await resetSchema(pool, { force: true });
await migrate(pool);
await seed();

const server = (await createApp()).listen(0);
const url = `http://localhost:${server.address().port}/graphql`;

/** Send a GraphQL operation. `status` is the HTTP-like code in `extensions.status`. */
const gql = async (query, variables, token) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  const err = body.errors?.[0];
  return { data: body.data, errors: body.errors, message: err?.message, status: err ? err.extensions?.status || 400 : 200, fields: err?.extensions?.errors };
};

const REGISTER = 'mutation($input: RegisterInput!){ register(input:$input){ token user{ id role } } }';
const LOGIN = 'mutation($input: LoginInput!){ login(input:$input){ token user{ role } } }';
const CREATE_COURSE = 'mutation($input: CourseInput!){ createCourse(input:$input){ id title } }';
const DETAIL = 'query($id:ID!){ course(id:$id){ title lessonCount hasQuiz instructor{ name } } }';
const LIST = 'query($s:String){ courses(search:$s){ courses{ id title lessonCount } pagination{ total } } }';
const LESSONS = 'query($id:ID!){ lessons(courseId:$id){ id } }';
const QUIZ = 'query($id:ID!){ quiz(courseId:$id){ questions{ correctIndex } } }';
const ENROLL = 'mutation($id:ID!){ enroll(courseId:$id){ id } }';
const COMPLETE = 'mutation($c:ID!,$l:ID!){ completeLesson(courseId:$c,lessonId:$l){ progress status } }';
const SUBMIT = 'mutation($id:ID!,$a:[Int!]){ submitQuiz(courseId:$id,answers:$a){ score percentage passed } }';
const DASH = '{ studentDashboard{ stats{ enrolled completed } quizScores{ percentage } } }';
const DELETE = 'mutation($id:ID!){ deleteCourse(id:$id) }';
const POST = 'mutation($input: PostInput!){ createPost(input:$input){ id title likesCount commentsCount likedByMe author{ name } course{ title } } }';
const LIKE = 'mutation($id:ID!){ toggleLike(postId:$id){ liked likesCount } }';
const FOLLOW = 'mutation($id:ID!){ toggleFollow(userId:$id){ following followersCount } }';
const FEED = '{ feed{ posts{ id title author{ name } } pagination{ total } } }';
const PROFILE = 'query($id:ID!){ user(id:$id){ name email followersCount followingCount postsCount isFollowing } }';

let n = 0;
const ok = (name) => console.log(`  ✓ ${++n}. ${name}`);
const count = async (sql, params = []) => (await pool.query(sql, params)).rows[0].n;

try {
  // 1 duplicate registration
  let r = await gql(REGISTER, { input: { name: 'Sam', email: 'sam@x.com', password: 'secret1' } });
  assert.equal(r.status, 200);
  const sam = r.data.register.token;
  const samId = r.data.register.user.id;
  assert.equal(r.data.register.user.role, 'student');
  r = await gql(REGISTER, { input: { name: 'Sam', email: ' SAM@x.com ', password: 'secret1' } });
  assert.equal(r.status, 409); ok('duplicate registration blocked (case / spaces)');

  // 2 login validation
  r = await gql(LOGIN, { input: { email: 'sam@x.com', password: 'wrong' } });
  assert.equal(r.status, 401);
  r = await gql(LOGIN, { input: { email: 'admin@lms.com', password: 'Admin@123' } });
  assert.equal(r.status, 200); const admin = r.data.login.token; ok('login credentials validated');

  // 5 mandatory fields
  r = await gql(REGISTER, { input: { email: 'bad' } });
  assert.equal(r.status, 400); assert.ok(r.fields.length >= 2);
  r = await gql(CREATE_COURSE, { input: { title: '' } }, admin);
  assert.equal(r.status, 400); ok('mandatory fields validated');

  // 3 admin restriction
  const course = { title: 'New', description: 'D', category: 'C' };
  r = await gql(CREATE_COURSE, { input: course }, sam);
  assert.equal(r.status, 403);
  r = await gql(CREATE_COURSE, { input: course });
  assert.equal(r.status, 401);
  r = await gql(CREATE_COURSE, { input: course }, admin);
  assert.equal(r.status, 200); ok('admin operations restricted (401/403) and work for admin');

  // search + computed fields
  r = await gql(LIST, { s: 'react' });
  assert.equal(r.data.courses.courses.length, 1); assert.equal(r.data.courses.pagination.total, 1); ok('course search works');
  const courseId = r.data.courses.courses[0].id;
  r = await gql(LIST, { s: '100%_' });
  assert.equal(r.status, 200); assert.equal(r.data.courses.courses.length, 0);
  r = await gql(DETAIL, { id: courseId });
  assert.equal(r.status, 200); assert.ok(r.data.course.lessonCount > 0); assert.equal(r.data.course.hasQuiz, true); assert.ok(r.data.course.instructor.name);
  ok('course detail resolves computed fields (lessonCount, hasQuiz, instructor)');

  // 6 unauthorized lesson access
  r = await gql(LESSONS, { id: courseId }, sam);
  assert.equal(r.status, 403);
  r = await gql(QUIZ, { id: courseId }, sam);
  assert.equal(r.status, 403); ok('lessons/quiz blocked before enrollment');

  // 4 duplicate enrollment
  r = await gql(ENROLL, { id: courseId }, sam);
  assert.equal(r.status, 200);
  r = await gql(ENROLL, { id: courseId }, sam);
  assert.equal(r.status, 409);
  r = await gql(ENROLL, { id: courseId }, admin);
  assert.equal(r.status, 403); ok('duplicate enrollment blocked; admins cannot enroll');

  // lessons + progress (status kept in sync by a trigger)
  r = await gql(LESSONS, { id: courseId }, sam);
  assert.equal(r.status, 200); const lessons = r.data.lessons;
  for (const [i, l] of lessons.entries()) {
    r = await gql(COMPLETE, { c: courseId, l: l.id }, sam);
    assert.equal(r.data.completeLesson.progress, Math.round(((i + 1) / lessons.length) * 100));
  }
  assert.equal(r.data.completeLesson.status, 'completed');
  r = await gql(COMPLETE, { c: courseId, l: lessons[0].id }, sam);
  assert.equal(r.data.completeLesson.progress, 100); ok('progress tracked to 100% / completed (idempotent)');

  // 7 quiz score
  r = await gql(QUIZ, { id: courseId }, sam);
  assert.equal(r.data.quiz.questions[0].correctIndex, null); // hidden from student
  r = await gql(SUBMIT, { id: courseId, a: [1, 1] }, sam);
  // React quiz: Q1 correct=1, Q2 correct=0 -> 1/2 = 50%, passing 60 -> fail
  assert.equal(r.data.submitQuiz.score, 1); assert.equal(r.data.submitQuiz.percentage, 50); assert.equal(r.data.submitQuiz.passed, false);
  r = await gql(SUBMIT, { id: courseId, a: [1, 0] }, sam);
  assert.equal(r.data.submitQuiz.score, 2); assert.equal(r.data.submitQuiz.passed, true);
  r = await gql(SUBMIT, { id: courseId, a: [1] }, sam);
  assert.equal(r.status, 400);
  r = await gql(SUBMIT, { id: courseId, a: [1, 9] }, sam);
  assert.equal(r.status, 400); ok('quiz scored correctly, answers hidden, bad input rejected');

  // dashboard
  r = await gql(DASH, null, sam);
  assert.equal(r.data.studentDashboard.stats.enrolled, 1); assert.equal(r.data.studentDashboard.stats.completed, 1);
  assert.equal(r.data.studentDashboard.quizScores[0].percentage, 100); ok('student dashboard aggregates');

  // 8 meaningful errors
  r = await gql('query{ course(id:"notanid"){ id } }');
  assert.equal(r.status, 400); assert.equal(r.message, 'Invalid courseId');
  r = await gql('{ me{ id } }', null, 'garbage');
  assert.equal(r.status, 401);
  r = await gql('{ nope }');
  assert.ok(r.errors?.[0]?.message); ok('API errors are structured with messages');

  // extra security checks
  r = await gql('mutation($input: RegisterInput!){ register(input:$input){ user{ role } } }', { input: { name: 'Eve', email: 'eve@x.com', password: 'secret1', role: 'admin' } });
  assert.ok(r.errors); // unknown input field is rejected outright: role can never be sent
  r = await gql('{ studentDashboard{ stats{ enrolled } } }', null, admin);
  assert.equal(r.status, 403);
  r = await gql('{ adminDashboard{ courses } }', null, sam);
  assert.equal(r.status, 403);
  r = await gql(QUIZ, { id: courseId }, admin);
  assert.equal(typeof r.data.quiz.questions[0].correctIndex, 'number'); ok('role injection rejected, dashboards role-guarded, admin sees answers');

  // ---- social: discussions, likes, follows, feed
  r = await gql(REGISTER, { input: { name: 'Eve', email: 'eve@x.com', password: 'secret1' } });
  const eve = r.data.register.token; const eveId = r.data.register.user.id;

  r = await gql(POST, { input: { title: 'Hello', body: 'World' } });
  assert.equal(r.status, 401);
  r = await gql(POST, { input: { title: ' ', body: 'x' } }, sam);
  assert.equal(r.status, 400); assert.equal(r.message, 'Title is required');
  r = await gql(POST, { input: { title: 'Need help', body: 'React question', courseId } }, eve);
  assert.equal(r.status, 403);
  r = await gql(POST, { input: { title: 'Open topic', body: 'Anyone here?' } }, eve);
  assert.equal(r.status, 200); const evePost = r.data.createPost.id; assert.equal(r.data.createPost.author.name, 'Eve');
  r = await gql(POST, { input: { title: 'React tips', body: 'Use keys', courseId } }, sam);
  assert.equal(r.status, 200); assert.equal(r.data.createPost.course.title, 'React.js Fundamentals'); const samPost = r.data.createPost.id;
  r = await gql(POST, { input: { title: 'Announcement', body: 'Quiz is open', courseId } }, admin);
  assert.equal(r.status, 200); ok('posts: login required, validated, course tag needs enrollment (admin exempt)');

  r = await gql(LIKE, { id: evePost }, sam);
  assert.deepEqual(r.data.toggleLike, { liked: true, likesCount: 1 });
  r = await gql(LIKE, { id: evePost }, admin);
  assert.equal(r.data.toggleLike.likesCount, 2);
  r = await gql(LIKE, { id: evePost }, sam);
  assert.deepEqual(r.data.toggleLike, { liked: false, likesCount: 1 });
  r = await gql('query($id:ID!){ post(id:$id){ likesCount likedByMe } }', { id: evePost }, admin);
  assert.deepEqual(r.data.post, { likesCount: 1, likedByMe: true });
  r = await gql(LIKE, { id: '00000000-0000-0000-0000-000000000000' }, sam);
  assert.equal(r.status, 404); ok('likes toggle atomically; counter and likedByMe are correct');

  r = await gql('mutation($p:ID!,$b:String){ addComment(postId:$p, body:$b){ id body author{ name } } }', { p: samPost, b: '  nice  ' }, eve);
  assert.equal(r.data.addComment.body, 'nice'); const commentId = r.data.addComment.id;
  r = await gql('query($p:ID!){ comments(postId:$p){ body } post(id:$p){ commentsCount } }', { p: samPost }, sam);
  assert.equal(r.data.comments.length, 1); assert.equal(r.data.post.commentsCount, 1);
  r = await gql('mutation($id:ID!){ deleteComment(id:$id) }', { id: commentId }, sam);
  assert.equal(r.status, 403);
  r = await gql('mutation($id:ID!){ deletePost(id:$id) }', { id: samPost }, eve);
  assert.equal(r.status, 403);
  r = await gql('mutation($id:ID!){ deleteComment(id:$id) }', { id: commentId }, eve);
  assert.equal(r.data.deleteComment, true); ok('comments: counted, only author/admin can delete');

  r = await gql(FOLLOW, { id: samId }, sam);
  assert.equal(r.status, 400); assert.equal(r.message, 'You cannot follow yourself');
  r = await gql(FOLLOW, { id: eveId }, sam);
  assert.deepEqual(r.data.toggleFollow, { following: true, followersCount: 1 });
  r = await gql(FEED, null, sam);
  assert.ok(r.data.feed.posts.some((p) => p.id === evePost) && r.data.feed.posts.some((p) => p.id === samPost));
  assert.ok(!r.data.feed.posts.some((p) => p.author.name === 'Admin Instructor' && p.title === 'Announcement'));
  r = await gql(PROFILE, { id: eveId }, sam);
  assert.deepEqual(r.data.user, { name: 'Eve', email: null, followersCount: 1, followingCount: 0, postsCount: 1, isFollowing: true });
  r = await gql(FOLLOW, { id: eveId }, sam);
  assert.deepEqual(r.data.toggleFollow, { following: false, followersCount: 0 });
  r = await gql(FEED, null, sam);
  assert.ok(!r.data.feed.posts.some((p) => p.id === evePost)); ok('follows: no self-follow, feed = followed + own posts, email hidden from others');

  r = await gql(PROFILE, { id: eveId }, eve);
  assert.equal(r.data.user.email, 'eve@x.com');
  r = await gql('mutation($i:ProfileInput!){ updateProfile(input:$i){ bio } }', { i: { bio: 'Learner' } }, eve);
  assert.equal(r.data.updateProfile.bio, 'Learner');
  r = await gql('mutation($i:ProfileInput!){ updateProfile(input:$i){ bio } }', { i: { name: 'E' } }, eve);
  assert.equal(r.status, 400); ok('profile: own email visible, update validated');

  // ---- hashtags, mentions, threaded comments, suggestions
  r = await gql('query{ me{ username } }', null, sam); const samName = r.data.me.username;
  r = await gql('query{ me{ username } }', null, eve); const eveName = r.data.me.username;
  assert.match(samName, /^[a-z0-9_]{3,20}$/); assert.notEqual(samName, eveName);
  r = await gql(POST, { input: { title: 'Learning #GraphQL', body: `Thanks @${eveName}! Also #graphql and #sql. C# is not a tag, nor is mail@me.com` } }, sam);
  const tagged = r.data.createPost.id;
  const POST_X = 'query($id:ID!){ post(id:$id){ tags mentions{ username } } }';
  r = await gql(POST_X, { id: tagged }, sam);
  assert.deepEqual(r.data.post.tags, ['graphql', 'sql']);
  assert.deepEqual(r.data.post.mentions.map((u) => u.username), [eveName]);
  r = await gql('query($t:String){ posts(tag:$t){ posts{ id } } trendingTags(limit:10){ tag postsCount } }', { t: '#GraphQL' }, eve);
  assert.deepEqual(r.data.posts.posts.map((p) => p.id), [tagged]);
  assert.deepEqual(r.data.trendingTags.find((t) => t.tag === 'graphql'), { tag: 'graphql', postsCount: 1 });
  assert.equal(r.data.trendingTags[0].tag, 'react'); // used by two seed posts: most frequent first
  r = await gql('query{ posts(tag:"!!"){ posts{ id } } }', null, eve);
  assert.equal(r.status, 400);
  r = await gql('query{ mentions{ posts{ id } } }', null, eve);
  assert.ok(r.data.mentions.posts.some((p) => p.id === tagged));
  r = await gql('mutation($i:ProfileInput!){ updateProfile(input:$i){ username } }', { i: { username: 'Bad Name!' } }, eve);
  assert.equal(r.status, 400);
  ok('hashtags and mentions: parsed by trigger, tag filter, trending, mentions feed, username rules');

  const ADD = 'mutation($p:ID!,$b:String,$parent:ID){ addComment(postId:$p, body:$b, parentId:$parent){ id depth parentId mentions{ username } } }';
  r = await gql(ADD, { p: tagged, b: `top level @${samName}` }, eve);
  const c0 = r.data.addComment; assert.equal(c0.depth, 0); assert.deepEqual(c0.mentions.map((u) => u.username), [samName]);
  r = await gql(ADD, { p: tagged, b: 'reply 1', parent: c0.id }, sam); const c1 = r.data.addComment; assert.equal(c1.depth, 1);
  r = await gql(ADD, { p: tagged, b: 'reply 2', parent: c1.id }, eve); const c2 = r.data.addComment;
  r = await gql(ADD, { p: tagged, b: 'reply 3', parent: c2.id }, sam); const c3 = r.data.addComment; assert.equal(c3.depth, 3);
  await gql(ADD, { p: tagged, b: 'second top level' }, sam);
  r = await gql(ADD, { p: tagged, b: 'too deep', parent: c3.id }, eve);
  assert.equal(r.status, 400); assert.match(r.message, /at most 4 levels/);
  r = await gql(ADD, { p: samPost, b: 'wrong post', parent: c0.id }, eve);
  assert.equal(r.status, 400);
  r = await gql('query($p:ID!){ comments(postId:$p){ body depth } post(id:$p){ commentsCount } }', { p: tagged }, eve);
  assert.deepEqual(r.data.comments.map((c) => [c.body, c.depth]),
    [[`top level @${samName}`, 0], ['reply 1', 1], ['reply 2', 2], ['reply 3', 3], ['second top level', 0]]);
  assert.equal(r.data.post.commentsCount, 5);
  r = await gql('mutation($id:ID!){ deleteComment(id:$id) }', { id: c0.id }, eve); // replies go with it
  r = await gql('query($p:ID!){ comments(postId:$p){ body } post(id:$p){ commentsCount } }', { p: tagged }, eve);
  assert.deepEqual(r.data.comments.map((c) => c.body), ['second top level']); assert.equal(r.data.post.commentsCount, 1);
  ok('threaded comments: recursive tree order, depth limit, same-post rule, delete cascades to replies');

  r = await gql('query{ suggestedUsers(limit: 5){ user{ id username } mutualCount } }', null, sam);
  assert.ok(r.data.suggestedUsers.length > 0 && r.data.suggestedUsers.every((s) => s.user.id !== samId));
  await gql(FOLLOW, { id: eveId }, sam);
  r = await gql('query{ suggestedUsers(limit: 20){ user{ id } } }', null, sam);
  assert.ok(!r.data.suggestedUsers.some((s) => s.user.id === eveId)); // already followed
  ok('suggested users: excludes me and people I already follow');

  // ---- database-level rules (PL/pgSQL, constraints, triggers)
  await assert.rejects(pool.query('INSERT INTO follows VALUES ($1, $1)', [samId]), { code: '23514' });
  await assert.rejects(pool.query("INSERT INTO users (name, email, password_hash) VALUES ('Zed', 'SAM@X.COM', 'h')"), { code: '23505' });
  assert.equal(await count('SELECT count(*)::int AS n FROM enrollments WHERE student_id = $1 AND course_id = $2', [samId, courseId]), 1);
  const lessonId = lessons[0].id;
  await pool.query('DELETE FROM lessons WHERE id = $1', [lessonId]);
  r = await gql(DASH, null, sam);
  assert.equal(r.data.studentDashboard.stats.completed, 1); // remaining lessons were all completed
  await pool.query("INSERT INTO lessons (course_id, title, content, position) VALUES ($1, 'Extra', 'More', 9)", [courseId]);
  r = await gql(DASH, null, sam);
  assert.equal(r.data.studentDashboard.stats.completed, 0); ok('DB rules: constraints hold; adding a lesson re-opens a completed course (trigger)');

  // cascade delete
  r = await gql(DELETE, { id: courseId }, admin);
  assert.equal(r.data.deleteCourse, true);
  assert.equal(await count('SELECT count(*)::int AS n FROM enrollments WHERE course_id = $1', [courseId]), 0);
  assert.equal(await count('SELECT count(*)::int AS n FROM lessons WHERE course_id = $1', [courseId]), 0);
  assert.equal(await count('SELECT count(*)::int AS n FROM posts WHERE course_id IS NOT NULL'), 0); // posts kept, tag cleared
  ok('course delete cascades; discussion posts survive without the tag');

  console.log('\nAll smoke tests passed.');
} catch (e) {
  console.error('\nFAILED:', e);
  process.exitCode = 1;
} finally {
  server.close();
  await closeDB();
}
