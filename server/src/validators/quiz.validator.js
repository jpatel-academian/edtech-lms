import { body } from 'express-validator';
import { QUIZ_LIMITS } from '../constants/index.js';

export const quizRules = [
  body('title').trim().notEmpty().withMessage('Quiz title is required'),
  body('passingScore').optional().isInt({ min: 0, max: 100 }).withMessage('Passing score must be 0-100'),
  body('questions').isArray({ min: 1 }).withMessage('Add at least one question'),
  body('questions.*.text').trim().notEmpty().withMessage('Every question needs text'),
  body('questions.*.options')
    .isArray({ min: QUIZ_LIMITS.MIN_OPTIONS, max: QUIZ_LIMITS.MAX_OPTIONS })
    .withMessage(`Every question needs ${QUIZ_LIMITS.MIN_OPTIONS}-${QUIZ_LIMITS.MAX_OPTIONS} options`),
  body('questions.*.options.*').trim().notEmpty().withMessage('Options cannot be empty'),
  body('questions.*.correctIndex').isInt({ min: 0 }).withMessage('Every question needs a correct answer'),
];

export const quizSubmitRules = [
  body('answers').isArray({ min: 1 }).withMessage('Answers are required'),
  body('answers.*').isInt({ min: 0 }).withMessage('Each answer must be an option index'),
];
