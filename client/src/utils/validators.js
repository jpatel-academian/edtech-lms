import { EMAIL_REGEX } from '../constants/index.js';

/**
 * Client-side form validators. Each returns an object `{ field: message }`
 * that is empty when the form is valid. The API remains the source of truth.
 */

const validateEmail = (email) => {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_REGEX.test(email)) return 'Enter a valid email';
  return null;
};

/** Remove null entries so `{}` means valid. */
const compact = (errors) => Object.fromEntries(Object.entries(errors).filter(([, v]) => v));

export const validateLogin = ({ email, password }) =>
  compact({ email: validateEmail(email), password: password ? null : 'Password is required' });

export const validateRegister = ({ name, email, password, confirm }) =>
  compact({
    name: name.trim().length < 2 ? 'Name must be at least 2 characters' : null,
    email: validateEmail(email),
    password: password.length < 6 ? 'Password must be at least 6 characters' : null,
    confirm: confirm !== password ? 'Passwords do not match' : null,
  });

export const validateCourse = ({ title, description, category }) =>
  compact({
    title: title.trim() ? null : 'Title is required',
    description: description.trim() ? null : 'Description is required',
    category: category.trim() ? null : 'Category is required',
  });

export const validateLesson = ({ title, content }) =>
  compact({
    title: title.trim() ? null : 'Lesson title is required',
    content: content.trim() ? null : 'Lesson content is required',
  });

/**
 * Validate a quiz form.
 * @returns {string|null} first error message, or null when valid.
 */
export const validateQuiz = ({ title, questions }) => {
  if (!title.trim()) return 'Quiz title is required';
  if (questions.length === 0) return 'Add at least one question';
  for (const [i, q] of questions.entries()) {
    if (!q.text.trim()) return `Question ${i + 1}: text is required`;
    if (q.options.some((o) => !o.trim())) return `Question ${i + 1}: fill all options`;
  }
  return null;
};

export const hasErrors = (errors) => Object.keys(errors).length > 0;
