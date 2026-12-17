/**
 * Shared test setup. Import this FIRST in every test file (it sets NODE_ENV=test before env.js loads).
 * Each file gets a fresh, migrated (and optionally seeded) `*_test` database; files run one at a time.
 */
import '../testEnv.js';
import env from '../../config/env.js';
import { pool } from '../../config/db.js';
import { ensureDatabase, migrate, resetSchema } from '../../db/migrate.js';
import { seed } from '../../seed/seed.js';

/**
 * Wipe and rebuild the test database.
 * @param {{ seeded?: boolean }} [opts] `seeded: true` also loads the demo data.
 */
export const prepareDatabase = async ({ seeded = false } = {}) => {
  // Safety: the schema is dropped, so only ever run against a database named *_test.
  if (!new URL(env.databaseUrl).pathname.endsWith('_test')) throw new Error('Refusing to run tests on a database not named *_test');
  await ensureDatabase(env.databaseUrl);
  await resetSchema(pool, { force: true });
  await migrate(pool);
  if (seeded) await seed();
};

export { pool };
