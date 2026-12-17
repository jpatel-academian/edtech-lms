import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import env from './config/env.js';
import { createGraphQLMiddleware } from './graphql/index.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';

/**
 * Builds the Express application (kept separate from `listen` for testability).
 * Exposes a single GraphQL endpoint at `/graphql` plus a health check.
 * @returns {Promise<import('express').Express>}
 */
export const createApp = async () => {
  const app = express();
  // The CSP is relaxed outside production so the Apollo Sandbox page can load.
  app.use(helmet({ contentSecurityPolicy: env.nodeEnv === 'production' ? undefined : false }));
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') app.use(morgan('dev'));

  app.get('/health', (_req, res) => res.json({ success: true, message: 'API is running' }));
  app.use('/graphql', await createGraphQLMiddleware());

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};

export default createApp;
