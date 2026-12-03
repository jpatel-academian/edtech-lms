import { body } from 'express-validator';

const email = body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Enter a valid email');

export const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  email,
  body('password').notEmpty().withMessage('Password is required').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

export const loginRules = [
  email,
  body('password').notEmpty().withMessage('Password is required'),
];
