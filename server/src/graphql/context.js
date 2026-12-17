import { getUserFromToken } from '../services/authService.js';
import { createLoaders } from './loaders.js';

/**
 * Per-request context. Reads the Bearer JWT and loads the user.
 * Never throws: public operations ignore a bad token, protected ones
 * re-throw `authError` from the guards.
 * @returns {Promise<{user: any|null, authError: Error|null, loaders: ReturnType<typeof createLoaders>}>}
 */
export const buildContext = async ({ req }) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return { user: null, authError: null, loaders: createLoaders(null) };

  try {
    const user = await getUserFromToken(token);
    return { user, authError: null, loaders: createLoaders(user) };
  } catch (authError) {
    return { user: null, authError, loaders: createLoaders(null) };
  }
};
