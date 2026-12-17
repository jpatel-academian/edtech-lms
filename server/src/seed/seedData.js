/** Sample catalog used by the seed script. */

export const ADMIN = {
  name: 'Admin Instructor',
  username: 'admin',
  email: process.env.SEED_ADMIN_EMAIL || 'admin@lms.com',
  password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
};

export const STUDENT = { name: 'Demo Student', username: 'student', email: 'student@lms.com', password: 'Student@123' };

/** Extra learners so the community, follow and feed features have something to show. */
export const LEARNERS = [
  { name: 'Priya Sharma', username: 'priya', email: 'priya@lms.com', password: 'Student@123', bio: 'Frontend learner. Loves React.' },
  { name: 'Rahul Verma', username: 'rahul', email: 'rahul@lms.com', password: 'Student@123', bio: 'Backend curious. Node and SQL.' },
];

/** `[follower, followee]` pairs (by email). */
export const FOLLOWS = [
  ['student@lms.com', 'priya@lms.com'],
  ['student@lms.com', 'admin@lms.com'],
  ['priya@lms.com', 'rahul@lms.com'],
  ['rahul@lms.com', 'student@lms.com'],
];

/** Sample discussion. `course` is a catalog title (or omitted for an open post); `likedBy` / `comments` use emails. */
/**
 * Sample discussion. `#tags` and `@usernames` in the text become hashtags and mentions (by trigger).
 * `comments`: `[email, text, parentIndex?]`; `parentIndex` is the position of the comment being replied to.
 */
export const POSTS = [
  {
    author: 'admin@lms.com', course: 'React.js Fundamentals',
    title: 'Welcome to the React discussion',
    body: 'Ask questions about hooks, props and routing here. Share what you are building! #react #welcome',
    likedBy: ['student@lms.com', 'priya@lms.com'],
    comments: [['priya@lms.com', 'Excited to start. Any tips for useEffect?']],
  },
  {
    author: 'priya@lms.com', course: 'React.js Fundamentals',
    title: 'useEffect cleanup: when do you need it?',
    body: 'I keep forgetting the cleanup function. Timers and subscriptions need it, right? @admin #react #hooks',
    likedBy: ['rahul@lms.com'],
    comments: [
      ['admin@lms.com', 'Exactly. Anything you start in an effect should be stopped in its cleanup.'],
      ['priya@lms.com', 'Thanks @admin! What about event listeners?', 0],
      ['admin@lms.com', 'Same rule: remove them in the cleanup.', 1],
      ['rahul@lms.com', 'Good thread. Bookmarking it.'],
    ],
  },
  {
    author: 'rahul@lms.com',
    title: 'Why PostgreSQL for this project?',
    body: 'Constraints and PL/pgSQL functions let the database enforce rules no matter which app writes to it. @priya what do you think? #postgres #sql',
    likedBy: ['student@lms.com', 'priya@lms.com', 'admin@lms.com'],
    comments: [['student@lms.com', 'The CHECK constraints saved me twice already. #postgres']],
  },
];

/** Who is enrolled in what, and how many lessons they finished. */
export const ENROLLMENTS = [
  { student: 'student@lms.com', course: 'React.js Fundamentals', completed: 2 },
  { student: 'priya@lms.com', course: 'React.js Fundamentals', completed: 1 },
  { student: 'rahul@lms.com', course: 'Node.js & Express APIs', completed: 0 },
];

export const CATALOG = [
  {
    title: 'JavaScript ES6+ Essentials', category: 'Programming', level: 'Beginner',
    description: 'Learn modern JavaScript: let/const, arrow functions, destructuring, modules and async/await.',
    lessons: ['Variables and Scope', 'Arrow Functions', 'Destructuring and Spread', 'Promises and async/await'],
    quiz: [
      { text: 'Which keyword declares a block-scoped constant?', options: ['var', 'let', 'const', 'static'], correctIndex: 2 },
      { text: 'What does the spread operator look like?', options: ['...', '=>', '??', '::'], correctIndex: 0 },
      { text: 'async functions always return a...', options: ['string', 'Promise', 'callback', 'generator'], correctIndex: 1 },
    ],
  },
  {
    title: 'React.js Fundamentals', category: 'Web Development', level: 'Intermediate',
    description: 'Build interactive UIs with components, props, state, hooks and routing.',
    lessons: ['Components and JSX', 'Props and State', 'Hooks: useEffect', 'React Router'],
    quiz: [
      { text: 'Which hook manages local state?', options: ['useRef', 'useState', 'useMemo', 'useId'], correctIndex: 1 },
      { text: 'JSX stands for...', options: ['JavaScript XML', 'Java Syntax Extension', 'JSON XML', 'JS Extra'], correctIndex: 0 },
    ],
  },
  {
    title: 'Node.js & Express APIs', category: 'Backend', level: 'Intermediate',
    description: 'Design APIs with Express, middleware, JWT auth, GraphQL and PostgreSQL.',
    lessons: ['Node Basics', 'Express Routing', 'Middleware', 'PostgreSQL with pg'],
    quiz: [
      { text: 'Which HTTP method is idempotent and replaces a resource?', options: ['POST', 'PUT', 'PATCH', 'CONNECT'], correctIndex: 1 },
    ],
  },
];
