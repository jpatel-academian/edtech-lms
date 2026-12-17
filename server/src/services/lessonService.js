import * as lessonRepository from '../repositories/lessonRepository.js';
import ApiError from '../utils/ApiError.js';
import { assertCourseExists } from './courseService.js';

export const listLessons = (courseId) => lessonRepository.listByCourse(courseId);

export const createLesson = async (courseId, data) => {
  await assertCourseExists(courseId);
  return lessonRepository.insert(courseId, data);
};

export const updateLesson = async (courseId, lessonId, data) => {
  const lesson = await lessonRepository.update(courseId, lessonId, data);
  if (!lesson) throw ApiError.notFound('Lesson not found');
  return lesson;
};

/** Delete a lesson; students' progress for it is removed by the cascade and enrollment status is re-synced by a trigger. */
export const deleteLesson = async (courseId, lessonId) => {
  if (!(await lessonRepository.remove(courseId, lessonId))) throw ApiError.notFound('Lesson not found');
};
