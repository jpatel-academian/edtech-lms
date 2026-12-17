import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const MIGRATIONS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

/** Same server, different database name. */
const withDatabase = (url, name) => {
  const u = new URL(url);
  u.pathname = `/${name}`;
  return u.toString();
};

/**
 * Create the database named in `databaseUrl` if it does not exist yet
 * (connects to the maintenance database `postgres` to do so).
 * @param {string} databaseUrl
 * @returns {Promise<boolean>} true when it was created.
 */
export const ensureDatabase = async (databaseUrl) => {
  const name = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  const probe = new pg.Client({ connectionString: databaseUrl });
  try {
    await probe.connect();
    return false;
  } catch (err) {
    if (err.code !== '3D000') throw err; // 3D000 = database does not exist
  } finally {
    await probe.end().catch(() => {});
  }

  const admin = new pg.Client({ connectionString: withDatabase(databaseUrl, 'postgres') });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE "${name.replace(/"/g, '""')}"`);
  } finally {
    await admin.end();
  }
  return true;
};

/**
 * Apply pending `migrations/*.sql` files in order, each inside a transaction.
 * @param {pg.Pool|pg.Client} db
 * @returns {Promise<string[]>} Names of the migrations applied now.
 */
export const migrate = async (db) => {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);

  const done = new Set((await db.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
  const applied = [];

  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    const client = db.connect ? await db.connect() : db; // a Pool hands out one connection so BEGIN..COMMIT stay together
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw new Error(`Migration ${file} failed: ${err.message}`);
    } finally {
      if (client !== db) client.release();
    }
    applied.push(file);
  }
  return applied;
};

/** Drop everything in the public schema. Only allowed on databases whose name ends with `_test`, or when forced. */
export const resetSchema = async (db, { force = false } = {}) => {
  const { rows } = await db.query('SELECT current_database() AS name');
  if (!force && !rows[0].name.endsWith('_test')) {
    throw new Error(`Refusing to reset "${rows[0].name}". Use a *_test database or pass --force.`);
  }
  await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
};
