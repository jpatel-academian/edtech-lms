import { many, one } from '../config/db.js';
import { updateRow } from '../utils/sql.js';

const UPDATABLE_COLUMNS = { title: 'title', description: 'description', category: 'category', level: 'level', thumbnail: 'thumbnail' };

const COURSE_SELECT = `
  SELECT c.id, c.title, c.description, c.category, c.level, c.thumbnail, c.created_at,
         c.instructor_id, u.name AS instructor_name
  FROM courses c JOIN users u ON u.id = c.instructor_id`;

/** SQL columns for embedding a course in another query (read back with `toCourseRef`). */
export const COURSE_REF_SQL = `c.id AS course_id, c.title AS course_title, c.description AS course_description,
  c.category AS course_category, c.level AS course_level, c.thumbnail AS course_thumbnail,
  c.instructor_id AS course_instructor_id, c.created_at AS course_created_at`;

/** Rebuild the embedded course from a row selected with `COURSE_REF_SQL`. */
export const toCourseRef = (row) => ({
  id: row.courseId,
  title: row.courseTitle,
  description: row.courseDescription,
  category: row.courseCategory,
  level: row.courseLevel,
  thumbnail: row.courseThumbnail,
  instructorId: row.courseInstructorId,
  createdAt: row.courseCreatedAt,
});

/**
 * Courses (newest first) with `instructorName`, `lessonCount` and a `total` column for pagination.
 * @param {{pattern: string|null, category: string|null, level: string|null, limit: number, offset: number}} q
 */
export const list = ({ pattern, category, level, limit, offset }) =>
  many(
    `SELECT t.*, (SELECT count(*) FROM lessons x WHERE x.course_id = t.id) AS lesson_count, count(*) OVER () AS total
     FROM (${COURSE_SELECT}) t
     WHERE ($1::text IS NULL OR t.title ILIKE $1 OR t.description ILIKE $1 OR t.category ILIKE $1)
       AND ($2::text IS NULL OR lower(t.category) = lower($2))
       AND ($3::course_level IS NULL OR t.level = $3::course_level)
     ORDER BY t.created_at DESC, t.id
     LIMIT $4 OFFSET $5`,
    [pattern, category, level, limit, offset]
  );

export const findById = (id) => one(`${COURSE_SELECT} WHERE c.id = $1`, [id]);

export const findByIds = (ids) => many(`${COURSE_SELECT} WHERE c.id = ANY($1::uuid[])`, [ids]);

export const exists = async (id) => Boolean(await one('SELECT 1 AS found FROM courses WHERE id = $1', [id]));

/** Insert a course and return its id. */
export const insert = async (data, instructorId) =>
  (await one(
    `INSERT INTO courses (title, description, category, level, thumbnail, instructor_id)
     VALUES ($1, $2, $3, COALESCE($4::course_level, 'Beginner'), COALESCE($5, ''), $6) RETURNING id`,
    [data.title, data.description, data.category, data.level ?? null, data.thumbnail ?? null, instructorId]
  )).id;

/** Update the given fields. Returns `{ id }`, or null when the course does not exist. */
export const update = (id, data) => updateRow('courses', UPDATABLE_COLUMNS, data, { id }, 'id');

/** Delete a course (children go through foreign-key cascades). Returns `{ id }` or null. */
export const remove = (id) => one('DELETE FROM courses WHERE id = $1 RETURNING id', [id]);

/** Rows of `{ courseId, n }` for the given courses. */
export const lessonCounts = (ids) =>
  many('SELECT course_id, count(*) AS n FROM lessons WHERE course_id = ANY($1::uuid[]) GROUP BY course_id', [ids]);

/** Rows of `{ courseId }` for the given courses that have a quiz. */
export const withQuiz = (ids) => many('SELECT course_id FROM quizzes WHERE course_id = ANY($1::uuid[])', [ids]);
