import { checkTextFields, createChecker, isBlank, isMissing, sanitize } from './common.js';

const LIMITS = { title: 150, body: 2000, comment: 1000, bio: 300 };
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const TAG_RE = /^[a-z][a-z0-9_]{1,29}$/;

/** Validate a discussion post. `courseId` is optional (tags the post to a course). */
export const validatePost = (input) => {
  const c = createChecker();
  checkTextFields(c, input, [['title', 'Title'], ['body', 'Body']]);
  if (!isBlank(input.title)) c.check('title', input.title.trim().length <= LIMITS.title, `Title must be at most ${LIMITS.title} characters`);
  if (!isBlank(input.body)) c.check('body', input.body.trim().length <= LIMITS.body, `Body must be at most ${LIMITS.body} characters`);
  c.done();
  return sanitize(input);
};

/** Validate a comment body and return it trimmed. */
export const validateComment = (body) => {
  const c = createChecker();
  c.check('body', !isBlank(body), 'Comment cannot be empty');
  if (!isBlank(body)) c.check('body', body.trim().length <= LIMITS.comment, `Comment must be at most ${LIMITS.comment} characters`);
  c.done();
  return body.trim();
};

/** Validate profile updates (only provided fields are checked). */
export const validateProfile = (input) => {
  const c = createChecker();
  if (!isMissing(input.name)) c.check('name', !isBlank(input.name) && input.name.trim().length >= 2, 'Name must be at least 2 characters');
  if (!isMissing(input.username)) {
    c.check('username', USERNAME_RE.test(input.username.trim().toLowerCase()), 'Username must be 3-20 characters: letters, digits or underscore');
  }
  if (!isMissing(input.bio)) c.check('bio', input.bio.length <= LIMITS.bio, `Bio must be at most ${LIMITS.bio} characters`);
  c.done();
  return sanitize(input);
};

/** Normalise a hashtag filter: `#GraphQL` -> `graphql`. */
export const validateTag = (tag) => {
  const c = createChecker();
  const clean = String(tag).trim().replace(/^#/, '').toLowerCase();
  c.check('tag', TAG_RE.test(clean), 'Tag must start with a letter and use 2-30 letters, digits or underscore');
  c.done();
  return clean;
};
