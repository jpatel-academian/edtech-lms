import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import env from '../config/env.js';
import typeDefs from './typeDefs/index.js';
import resolvers from './resolvers/index.js';
import { buildContext } from './context.js';
import { formatError } from './errors.js';

/**
 * Create and start the Apollo server and return an Express middleware for it.
 * Introspection / playground are only enabled outside production.
 * @returns {Promise<import('express').RequestHandler>}
 */
export const createGraphQLMiddleware = async () => {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    formatError,
    introspection: env.nodeEnv !== 'production',
  });
  await server.start();
  return expressMiddleware(server, { context: buildContext });
};
