import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { ROLES } from '../constants/index.js';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import Enrollment from '../models/Enrollment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { ADMIN, CATALOG, STUDENT } from './seedData.js';

const MODELS = [User, Course, Lesson, Quiz, Enrollment, QuizAttempt];

/** Create one course with its lessons and quiz. */
const createCourse = async (item, instructorId) => {
  const course = await Course.create({
    title: item.title, description: item.description, category: item.category, level: item.level, instructor: instructorId,
  });
  await Lesson.insertMany(item.lessons.map((title, i) => ({
    course: course._id,
    title,
    order: i + 1,
    content: `Welcome to "${title}". This lesson covers the key concepts with examples and practice tasks.`,
  })));
  await Quiz.create({ course: course._id, title: `${item.title} Quiz`, passingScore: 60, questions: item.quiz });
};

/**
 * Seed an admin, a demo student and sample courses with lessons + quizzes.
 * WARNING: clears existing data. Run with `npm run seed`.
 */
export const seed = async () => {
  await Promise.all(MODELS.map((m) => m.deleteMany({})));
  const admin = await User.create({ ...ADMIN, role: ROLES.ADMIN });
  await User.create(STUDENT);
  for (const item of CATALOG) await createCourse(item, admin._id);
  console.log(`Seed complete -> ${ADMIN.email} / ${ADMIN.password} , ${STUDENT.email} / ${STUDENT.password}`);
};

// Run directly: `node src/seed/seed.js`
if (process.argv[1]?.endsWith('seed.js')) {
  connectDB().then(seed).then(() => mongoose.disconnect()).catch((e) => { console.error(e); process.exit(1); });
}
