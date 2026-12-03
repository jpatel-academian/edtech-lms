import { body } from 'express-validator';

const orderRule = body('order').optional().isInt({ min: 1 }).withMessage('Order must be a positive integer');

export const lessonRules = [
  body('title').trim().notEmpty().withMessage('Lesson title is required'),
  body('content').trim().notEmpty().withMessage('Lesson content is required'),
  orderRule,
];

export const lessonUpdateRules = [
  body('title').optional().trim().notEmpty().withMessage('Lesson title cannot be empty'),
  body('content').optional().trim().notEmpty().withMessage('Lesson content cannot be empty'),
  orderRule,
];
