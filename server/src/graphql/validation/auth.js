import { createChecker, isBlank, trim } from './common.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const checkEmail = (c, email) => {
  c.check('email', !isBlank(email), 'Email is required');
  if (!isBlank(email)) c.check('email', EMAIL_RE.test(email.trim()), 'Enter a valid email');
};

export const validateRegister = (input) => {
  const c = createChecker();
  c.check('name', !isBlank(input.name), 'Name is required');
  if (!isBlank(input.name)) c.check('name', input.name.trim().length >= 2, 'Name must be at least 2 characters');
  checkEmail(c, input.email);
  c.check('password', !isBlank(input.password), 'Password is required');
  if (!isBlank(input.password)) c.check('password', input.password.length >= 6, 'Password must be at least 6 characters');
  c.done();
  return { name: trim(input.name), email: trim(input.email), password: input.password };
};

export const validateLogin = (input) => {
  const c = createChecker();
  checkEmail(c, input.email);
  c.check('password', !isBlank(input.password), 'Password is required');
  c.done();
  return { email: trim(input.email), password: input.password };
};
