import { many, one } from '../config/db.js';
import { updateRow } from '../utils/sql.js';

const COLUMNS = 'id, course_id AS course, title, content, video_url, position AS "order"';
const UPDATABLE_COLUMNS = { title: 'title', content: 'content', videoUrl: 'video_url', order: 'position' };

export const listByCourse = (courseId) =>
  many(`SELECT ${COLUMNS} FROM lessons WHERE course_id = $1 ORDER BY position, created_at`, [courseId]);

/** Insert a lesson; without an `order` it goes last. */
export const insert = (courseId, data) =>
  one(
    `INSERT INTO lessons (course_id, title, content, video_url, position)
     VALUES ($1, $2, $3, COALESCE($4, ''), COALESCE($5, (SELECT count(*) + 1 FROM lessons WHERE course_id = $1)))
     RETURNING ${COLUMNS}`,
    [courseId, data.title, data.content, data.videoUrl ?? null, data.order ?? null]
  );

/** Update the given fields. Returns the lesson, or null when it is not in that course. */
export const update = (courseId, lessonId, data) =>
  updateRow('lessons', UPDATABLE_COLUMNS, data, { id: lessonId, course_id: courseId }, COLUMNS);

/** Delete a lesson (progress goes by cascade, enrollment status by trigger). Returns `{ id }` or null. */
export const remove = (courseId, lessonId) =>
  one('DELETE FROM lessons WHERE id = $1 AND course_id = $2 RETURNING id', [lessonId, courseId]);
