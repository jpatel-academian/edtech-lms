import mongoose from 'mongoose';
import env from './env.js';

/**
 * Connect to MongoDB using the URI from the environment.
 * @param {string} [uri] Optional override (used by tests / seed scripts).
 * @returns {Promise<typeof mongoose>}
 */
export const connectDB = async (uri = env.mongoUri) => {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};
