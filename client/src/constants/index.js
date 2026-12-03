/** Shared client constants. */

export const TOKEN_KEY = 'lms_token';

export const ROLES = Object.freeze({ ADMIN: 'admin', STUDENT: 'student' });

export const COURSE_LEVELS = Object.freeze(['Beginner', 'Intermediate', 'Advanced']);

export const ENROLLMENT_STATUS = Object.freeze({ ACTIVE: 'active', COMPLETED: 'completed' });

export const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export const QUIZ_DEFAULTS = Object.freeze({ PASSING_SCORE: 50, OPTION_COUNT: 4 });

/** Home page for a role after login. */
export const homeForRole = (role) => (role === ROLES.ADMIN ? '/admin/courses' : '/dashboard');
