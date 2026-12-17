import pg from 'pg';
import env from './env.js';
import { camelKeys } from '../utils/case.js';

// COUNT(*) etc. are BIGINT; return them as numbers (counts here are far below 2^53).
pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export const pool = new pg.Pool({ connectionString: env.databaseUrl, max: env.dbPoolMax });
pool.on('error', (err) => console.error('Unexpected PostgreSQL error:', err.message));

/**
 * Run a parameterised query and return all rows with camelCase keys.
 * @param {string} text SQL with $1, $2 ... placeholders.
 * @param {Array<any>} [params]
 * @returns {Promise<Array<Record<string, any>>>}
 */
export const many = async (text, params = []) => (await pool.query(text, params)).rows.map(camelKeys);

/** Like `many`, but returns the first row or `null`. */
export const one = async (text, params = []) => (await many(text, params))[0] ?? null;

/**
 * Run `fn` inside one transaction on a single connection (COMMIT on success, ROLLBACK if it throws).
 * @template T
 * @param {(client: pg.PoolClient) => Promise<T>} fn Use `client.query(...)` for every statement.
 * @returns {Promise<T>}
 */
export const withTransaction = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

/** Verify the database is reachable. */
export const connectDB = async () => {
  const { rows } = await pool.query('SELECT current_database() AS db, current_user AS usr');
  console.log(`PostgreSQL connected: ${rows[0].db} (user ${rows[0].usr})`);

  const { rows: schema } = await pool.query(`SELECT to_regclass('public.users') AS users`);
  if (!schema[0].users) {
    throw new Error('The database has no tables yet. Run `npm run seed` (or `npm run db:migrate`) from the project root, then start the server again.');
  }
};

export const closeDB = () => pool.end();
