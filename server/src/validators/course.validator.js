import { body, query } from 'express-validator';
import { COURSE_LEVELS, PAGINATION } from '../constants/index.js';

const levelRule = body('level').optional().isIn(COURSE_LEVELS).withMessage('Invalid level');

export const courseRules = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  levelRule,
];

export const courseUpdateRules = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('category').optional().trim().notEmpty().withMessage('Category cannot be empty'),
  levelRule,
];

export const courseListRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
  query('limit').optional().isInt({ min: 1, max: PAGINATION.MAX_LIMIT }).withMessage(`limit must be 1-${PAGINATION.MAX_LIMIT}`),
];
