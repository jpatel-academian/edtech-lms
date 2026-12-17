import * as courseRepository from '../repositories/courseRepository.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, toPage } from '../utils/pagination.js';
import { likePattern } from '../utils/sql.js';

const toCourse = ({ instructorName, ...course }) => ({
  ...course,
  instructor: { id: course.instructorId, name: instructorName },
});

/**
 * List courses with optional search / filters and pagination.
 * @param {{search?:string,category?:string,level?:string,page?:number,limit?:number}} q
 */
export const listCourses = async ({ search, category, level, page, limit } = {}) => {
  const { page: p, limit: l, skip } = getPagination({ page, limit });
  const rows = await courseRepository.list({
    pattern: search ? likePattern(search) : null,
    category: category || null,
    level: level || null,
    limit: l,
    offset: skip,
  });
  return toPage('courses', rows, p, l, toCourse);
};

/** @throws {ApiError} 404 when not found. */
export const getCourse = async (id) => {
  const row = await courseRepository.findById(id);
  if (!row) throw ApiError.notFound('Course not found');
  return toCourse(row);
};

/** @throws {ApiError} 404 when the course does not exist. */
export const assertCourseExists = async (id) => {
  if (!(await courseRepository.exists(id))) throw ApiError.notFound('Course not found');
};

export const createCourse = async (data, instructorId) => getCourse(await courseRepository.insert(data, instructorId));

export const updateCourse = async (id, data) => {
  if (!(await courseRepository.update(id, data))) throw ApiError.notFound('Course not found');
  return getCourse(id);
};

/** Delete a course; lessons, quiz, enrollments and attempts are removed by foreign-key cascades. */
export const deleteCourse = async (id) => {
  if (!(await courseRepository.remove(id))) throw ApiError.notFound('Course not found');
};

// ---- batch lookups for DataLoader (one query for many ids)

export const findCoursesByIds = (ids) => courseRepository.findByIds(ids);

/** @returns {Promise<Map<string, number>>} course id -> lesson count. */
export const lessonCountsByCourse = async (ids) => new Map((await courseRepository.lessonCounts(ids)).map((r) => [r.courseId, r.n]));

/** @returns {Promise<Set<string>>} ids of the courses that have a quiz. */
export const courseIdsWithQuiz = async (ids) => new Set((await courseRepository.withQuiz(ids)).map((r) => r.courseId));
