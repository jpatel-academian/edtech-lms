import env from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const start = async () => {
  try {
    await connectDB();
    const app = await createApp();
    app.listen(env.port, () => console.log(`GraphQL API ready at http://localhost:${env.port}/graphql`));
  } catch (err) {
    // Node reports a refused connection as an AggregateError with an empty message (IPv4 + IPv6 attempts).
    const code = err.code || err.errors?.[0]?.code;
    console.error('Failed to start server:', err.message || code || err);
    if (code === 'ECONNREFUSED') {
      console.error('PostgreSQL is not reachable. Start Docker Desktop, run `npm run db:up` (project root), then try again.');
    }
    process.exit(1);
  }
};

start();
