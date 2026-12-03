import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import Enrollment from '../models/Enrollment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import ApiError from '../utils/ApiError.js';
import pick from '../utils/pick.js';
import { containsRegex, exactRegex } from '../utils/regex.js';
import { buildPageMeta, getPagination } from '../utils/pagination.js';

const UPDATABLE_FIELDS = ['title', 'description', 'category', 'level', 'thumbnail'];

/**
 * Build the Mongo filter for course search / filtering.
 * @param {{search?:string,category?:string,level?:string}} q
 */
const buildCourseFilter = ({ search, category, level }) => {
  const filter = {};
  if (search) {
    const rx = containsRegex(search);
    filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
  }
  if (category) filter.category = exactRegex(category);
  if (level) filter.level = level;
  return filter;
};

/**
 * List courses with optional search / filters and pagination.
 * @param {{search?:string,category?:string,level?:string,page?:number,limit?:number}} q
 */
export const listCourses = async ({ search, category, level, page, limit } = {}) => {
  const filter = buildCourseFilter({ search, category, level });
  const { page: p, limit: l, skip } = getPagination({ page, limit });

  const [items, total] = await Promise.all([
    Course.find(filter).populate('instructor', 'name').sort('-createdAt').skip(skip).limit(l).lean(),
    Course.countDocuments(filter),
  ]);

  // Attach lesson counts in one aggregation.
  const counts = await Lesson.aggregate([
    { $match: { course: { $in: items.map((c) => c._id) } } },
    { $group: { _id: '$course', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  const courses = items.map((c) => ({ ...c, lessonCount: map.get(String(c._id)) || 0 }));

  return { courses, pagination: buildPageMeta(p, l, total) };
};

/** @throws {ApiError} 404 when not found. */
export const getCourse = async (id) => {
  const course = await Course.findById(id).populate('instructor', 'name').lean();
  if (!course) throw ApiError.notFound('Course not found');
  const [lessonCount, hasQuiz] = await Promise.all([
    Lesson.countDocuments({ course: id }),
    Quiz.exists({ course: id }),
  ]);
  return { ...course, lessonCount, hasQuiz: Boolean(hasQuiz) };
};

export const createCourse = (data, instructorId) =>
  Course.create({
    title: data.title,
    description: data.description,
    category: data.category,
    level: data.level,
    thumbnail: data.thumbnail,
    instructor: instructorId,
  });

export const updateCourse = async (id, data) => {
  const course = await Course.findByIdAndUpdate(id, pick(data, UPDATABLE_FIELDS), { returnDocument: 'after', runValidators: true });
  if (!course) throw ApiError.notFound('Course not found');
  return course;
};

/** Delete a course and everything that belongs to it. */
export const deleteCourse = async (id) => {
  const course = await Course.findByIdAndDelete(id);
  if (!course) throw ApiError.notFound('Course not found');
  await Promise.all([
    Lesson.deleteMany({ course: id }),
    Quiz.deleteMany({ course: id }),
    Enrollment.deleteMany({ course: id }),
    QuizAttempt.deleteMany({ course: id }),
  ]);
};
