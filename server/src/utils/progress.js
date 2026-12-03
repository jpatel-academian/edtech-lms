import { ENROLLMENT_STATUS } from '../constants/index.js';

/**
 * Progress % = completed lessons / total lessons.
 * @param {number} completed
 * @param {number} total
 * @returns {number} Integer 0-100.
 */
export const calcProgress = (completed, total) => (total === 0 ? 0 : Math.round((completed / total) * 100));

/**
 * Compute progress for an enrollment, ignoring completed ids whose lesson was deleted.
 * @param {Array<any>} completedLessonIds Lesson ids the student completed.
 * @param {Array<any>} courseLessonIds All lesson ids currently in the course.
 * @returns {{completedIds:string[], completedCount:number, totalLessons:number, progress:number, status:string}}
 */
export const computeProgress = (completedLessonIds, courseLessonIds) => {
  const all = courseLessonIds.map(String);
  const completedIds = completedLessonIds.map(String).filter((id) => all.includes(id));
  const progress = calcProgress(completedIds.length, all.length);
  return {
    completedIds,
    completedCount: completedIds.length,
    totalLessons: all.length,
    progress,
    status: all.length > 0 && progress === 100 ? ENROLLMENT_STATUS.COMPLETED : ENROLLMENT_STATUS.ACTIVE,
  };
};
