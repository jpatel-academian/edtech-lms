import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Sign a JWT for the given user.
 * @param {{id:string, role:string}} user
 * @returns {string} Signed token.
 */
const generateToken = (user) => jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export default generateToken;
