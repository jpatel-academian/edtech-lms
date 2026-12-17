import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const baseDatabaseUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/educonnect';

/** Same server and credentials, different database name. */
const withDatabaseName = (url, name) => {
  const u = new URL(url);
  u.pathname = `/${name}`;
  return u.toString();
};

/** Tests never touch the development database: they use `<db>_test` (or TEST_DATABASE_URL). */
const databaseUrl =
  nodeEnv === 'test'
    ? process.env.TEST_DATABASE_URL ||
      withDatabaseName(baseDatabaseUrl, `${new URL(baseDatabaseUrl).pathname.slice(1)}_test`)
    : baseDatabaseUrl;

/**
 * Centralised access to environment variables.
 * @type {{port:number, nodeEnv:string, databaseUrl:string, dbPoolMax:number, jwtSecret:string, jwtExpiresIn:string, clientUrl:string}}
 */
const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  databaseUrl,
  dbPoolMax: Number(process.env.DB_POOL_MAX) || 10,
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

export default env;
