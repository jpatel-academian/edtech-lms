import { many, one } from '../config/db.js';
import { updateRow } from '../utils/sql.js';

const USER_COLUMNS = 'u.id, u.name, u.username, u.email, u.role, u.bio, u.created_at';
const PROFILE_COLUMNS = { name: 'name', username: 'username', bio: 'bio' };

/**
 * Insert a student (the role column defaults to `student`).
 * Throws the raw pg error (23505 on a duplicate email); the caller decides what that means.
 * @param {{name:string,email:string,passwordHash:string}} data
 */
export const create = ({ name, email, passwordHash }) =>
  one(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     RETURNING id, name, username, email, role, bio, created_at`,
    [name, email, passwordHash]
  );

/** User row including `passwordHash`, looked up by (case-insensitive) email. */
export const findByEmailWithHash = (email) =>
  one(`SELECT ${USER_COLUMNS}, u.password_hash FROM users u WHERE u.email = lower(btrim($1))`, [email]);

export const findById = (id) => one(`SELECT ${USER_COLUMNS} FROM users u WHERE u.id = $1`, [id]);

export const findByIds = (ids) => many(`SELECT ${USER_COLUMNS} FROM users u WHERE u.id = ANY($1::uuid[])`, [ids]);

/**
 * Users by name or @username, with a `total` column for pagination.
 * @param {{pattern: string|null, limit: number, offset: number}} q `pattern` is an ILIKE pattern.
 */
export const search = ({ pattern, limit, offset }) =>
  many(
    `SELECT ${USER_COLUMNS}, count(*) OVER () AS total FROM users u
     WHERE ($1::text IS NULL OR u.name ILIKE $1 OR u.username ILIKE $1) ORDER BY u.name, u.id LIMIT $2 OFFSET $3`,
    [pattern, limit, offset]
  );

/** Update name / username / bio (only the keys present in `data`). Returns the row id, or null when the user is missing. */
export const updateProfile = (id, data) => updateRow('users', PROFILE_COLUMNS, data, { id }, 'id');

/**
 * "People you may know" through `suggest_users()` (friends of friends, then newest users).
 * Each row is a user plus `mutual_count`.
 */
export const suggest = (viewerId, limit) =>
  many(
    `SELECT ${USER_COLUMNS}, s.mutual AS mutual_count
     FROM suggest_users($1, $2) s JOIN users u ON u.id = s.user_id
     ORDER BY s.mutual DESC, u.id`,
    [viewerId, limit]
  );

export { USER_COLUMNS };
