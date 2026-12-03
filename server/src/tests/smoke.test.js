/**
 * End-to-end API smoke test using an in-memory MongoDB.
 * Run: `npm run test:smoke`. Verifies every mandatory validation.
 */
import './testEnv.js';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB } from '../config/db.js';
import { createApp } from '../app.js';
import { seed } from '../seed/seed.js';
import User from '../models/User.js';
import Enrollment from '../models/Enrollment.js';

const mongod = await MongoMemoryServer.create();
await connectDB(mongod.getUri());
await Promise.all([User.init(), Enrollment.init()]);
await seed();

const server = createApp().listen(0);
const base = `http://localhost:${server.address().port}/api/v1`;
const call = async (method, path, body, token) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, ...(await res.json()) };
};
let n = 0;
const ok = (name) => console.log(`  ✓ ${++n}. ${name}`);

try {
  // 1 duplicate registration
  let r = await call('POST', '/auth/register', { name: 'Sam', email: 'sam@x.com', password: 'secret1' });
  assert.equal(r.status, 201);
  const sam = r.data.token;
  r = await call('POST', '/auth/register', { name: 'Sam', email: 'SAM@x.com', password: 'secret1' });
  assert.equal(r.status, 409); ok('duplicate registration blocked');

  // 2 login validation
  r = await call('POST', '/auth/login', { email: 'sam@x.com', password: 'wrong' });
  assert.equal(r.status, 401);
  r = await call('POST', '/auth/login', { email: 'admin@lms.com', password: 'Admin@123' });
  assert.equal(r.status, 200); const admin = r.data.token; ok('login credentials validated');

  // 5 mandatory fields
  r = await call('POST', '/auth/register', { email: 'bad' });
  assert.equal(r.status, 400); assert.ok(r.errors.length >= 2);
  r = await call('POST', '/courses', { title: '' }, admin);
  assert.equal(r.status, 400); ok('mandatory fields validated');

  // 3 admin restriction
  r = await call('POST', '/courses', { title: 'T', description: 'D', category: 'C' }, sam);
  assert.equal(r.status, 403);
  r = await call('POST', '/courses', { title: 'T', description: 'D', category: 'C' });
  assert.equal(r.status, 401);
  r = await call('POST', '/courses', { title: 'New', description: 'D', category: 'C' }, admin);
  assert.equal(r.status, 201); ok('admin routes restricted (401/403) and work for admin');

  // search
  r = await call('GET', '/courses?search=react');
  assert.equal(r.data.courses.length, 1); ok('course search works');
  const courseId = r.data.courses[0]._id;

  // 6 unauthorized lesson access
  r = await call('GET', `/courses/${courseId}/lessons`, null, sam);
  assert.equal(r.status, 403);
  r = await call('GET', `/courses/${courseId}/quiz`, null, sam);
  assert.equal(r.status, 403); ok('lessons/quiz blocked before enrollment');

  // 4 duplicate enrollment
  r = await call('POST', `/courses/${courseId}/enroll`, null, sam);
  assert.equal(r.status, 201);
  r = await call('POST', `/courses/${courseId}/enroll`, null, sam);
  assert.equal(r.status, 409); ok('duplicate enrollment blocked');

  // lessons + progress
  r = await call('GET', `/courses/${courseId}/lessons`, null, sam);
  assert.equal(r.status, 200); const lessons = r.data;
  for (const [i, l] of lessons.entries()) {
    r = await call('POST', `/courses/${courseId}/lessons/${l._id}/complete`, null, sam);
    assert.equal(r.data.progress, Math.round(((i + 1) / lessons.length) * 100));
  }
  assert.equal(r.data.status, 'completed'); ok('progress tracked to 100% / completed');

  // 7 quiz score
  r = await call('GET', `/courses/${courseId}/quiz`, null, sam);
  assert.equal(r.data.questions[0].correctIndex, undefined); // hidden from student
  r = await call('POST', `/courses/${courseId}/quiz/submit`, { answers: [1, 1] }, sam);
  // React quiz: Q1 correct=1, Q2 correct=0 -> 1/2 = 50%, passing 60 -> fail
  assert.equal(r.data.score, 1); assert.equal(r.data.percentage, 50); assert.equal(r.data.passed, false);
  r = await call('POST', `/courses/${courseId}/quiz/submit`, { answers: [1, 0] }, sam);
  assert.equal(r.data.score, 2); assert.equal(r.data.passed, true);
  r = await call('POST', `/courses/${courseId}/quiz/submit`, { answers: [1] }, sam);
  assert.equal(r.status, 400); ok('quiz scored correctly, answers hidden, bad input rejected');

  // dashboard
  r = await call('GET', '/dashboard/student', null, sam);
  assert.equal(r.data.stats.enrolled, 1); assert.equal(r.data.stats.completed, 1);
  assert.equal(r.data.quizScores[0].percentage, 100); ok('student dashboard aggregates');

  // 8 meaningful errors
  r = await call('GET', '/courses/notanid');
  assert.equal(r.status, 400);
  r = await call('GET', '/nope');
  assert.equal(r.status, 404);
  r = await call('GET', '/auth/me', null, 'garbage');
  assert.equal(r.status, 401); ok('API errors are structured with messages');

  // cascade delete
  r = await call('DELETE', `/courses/${courseId}`, null, admin);
  assert.equal(r.status, 200);
  assert.equal(await Enrollment.countDocuments({ course: courseId }), 0); ok('course delete cascades');

  console.log('\nAll smoke tests passed.');
} catch (e) {
  console.error('\nFAILED:', e);
  process.exitCode = 1;
} finally {
  server.close();
  await mongoose.disconnect();
  await mongod.stop();
}
