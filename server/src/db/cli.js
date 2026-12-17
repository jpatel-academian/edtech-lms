import { closeDB, pool } from '../config/db.js';
import env from '../config/env.js';
import { ensureDatabase, migrate, resetSchema } from './migrate.js';

const COMMANDS = {
  create: async () => console.log((await ensureDatabase(env.databaseUrl)) ? 'Database created.' : 'Database already exists.'),
  migrate: async () => {
    const applied = await migrate(pool);
    console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Database is up to date.');
  },
  reset: async () => {
    await resetSchema(pool, { force: process.argv.includes('--force') });
    console.log(`Applied: ${(await migrate(pool)).join(', ')}`);
  },
};

const name = process.argv[2];
if (!COMMANDS[name]) {
  console.error(`Usage: node src/db/cli.js <${Object.keys(COMMANDS).join('|')}>`);
  process.exit(1);
}

try {
  if (name !== 'create') await ensureDatabase(env.databaseUrl);
  await COMMANDS[name]();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await closeDB();
}
