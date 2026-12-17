/** Shared constants (single source of truth for enums used across the API). */

export const ROLES = Object.freeze({ ADMIN: 'admin', STUDENT: 'student' });

export const COURSE_LEVELS = Object.freeze(['Beginner', 'Intermediate', 'Advanced']);

export const ENROLLMENT_STATUS = Object.freeze({ ACTIVE: 'active', COMPLETED: 'completed' });

export const PAGINATION = Object.freeze({ DEFAULT_PAGE: 1, DEFAULT_LIMIT: 9, MAX_LIMIT: 50, MAX_PAGE: 100000 });

export const QUIZ_LIMITS = Object.freeze({ MIN_OPTIONS: 2, MAX_OPTIONS: 6, DEFAULT_PASSING_SCORE: 50 });

export const BCRYPT_SALT_ROUNDS = 10;
