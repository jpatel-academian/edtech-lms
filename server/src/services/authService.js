import User from '../models/User.js';
import { ROLES } from '../constants/index.js';
import ApiError from '../utils/ApiError.js';
import generateToken from '../utils/generateToken.js';
import { toPublicUser } from '../utils/user.js';


/**
 * Register a new student. Role is never taken from client input.
 * @param {{name:string,email:string,password:string}} input
 * @throws {ApiError} 409 when the email already exists.
 */
export const register = async ({ name, email, password }) => {
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw ApiError.conflict('Email is already registered');

  const user = await User.create({ name, email, password, role: ROLES.STUDENT });
  return { user: toPublicUser(user), token: generateToken(user) };
};

/**
 * Validate credentials and return a JWT.
 * @throws {ApiError} 401 with a generic message for any credential failure.
 */
export const login = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  return { user: toPublicUser(user), token: generateToken(user) };
};
