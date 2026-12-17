import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { BCRYPT_SALT_ROUNDS } from '../constants/index.js';
import * as userRepository from '../repositories/userRepository.js';
import ApiError from '../utils/ApiError.js';
import generateToken from '../utils/generateToken.js';
import { isUuid } from '../utils/uuid.js';

/**
 * Register a new student. The role is never taken from client input (the column default is `student`).
 * @param {{name:string,email:string,password:string}} input
 * @throws {ApiError} 409 when the email already exists (UNIQUE constraint, safe under concurrency).
 */
export const register = async ({ name, email, password }) => {
  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  try {
    const user = await userRepository.create({ name, email, passwordHash });
    return { user, token: generateToken(user) };
  } catch (err) {
    if (err.code === '23505') throw ApiError.conflict('Email is already registered');
    throw err;
  }
};

/**
 * Validate credentials and return a JWT.
 * @throws {ApiError} 401 with a generic message for any credential failure.
 */
export const login = async ({ email, password }) => {
  const row = await userRepository.findByEmailWithHash(email);
  if (!row || !(await bcrypt.compare(password, row.passwordHash))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  const { passwordHash, ...user } = row;
  return { user, token: generateToken(user) };
};

/**
 * Resolve the user behind a JWT.
 * @param {string} token
 * @throws {Error} JWT errors (invalid / expired) or a 401 `ApiError` if the user no longer exists.
 */
export const getUserFromToken = async (token) => {
  const { id } = jwt.verify(token, env.jwtSecret);
  const user = isUuid(id) ? await userRepository.findById(id) : null;
  if (!user) throw ApiError.unauthorized('Invalid token, please log in again');
  return user;
};
