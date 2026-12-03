import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Sign a JWT for the given user.
 * @param {{_id:any, role:string}} user
 * @returns {string} Signed token.
 */
const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export default generateToken;
