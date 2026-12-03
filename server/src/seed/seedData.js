/** Sample catalog used by the seed script. */

export const ADMIN = {
  name: 'Admin Instructor',
  email: process.env.SEED_ADMIN_EMAIL || 'admin@lms.com',
  password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
};

export const STUDENT = { name: 'Demo Student', email: 'student@lms.com', password: 'Student@123' };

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
    description: 'Design REST APIs with Express, middleware, JWT auth and MongoDB.',
    lessons: ['Node Basics', 'Express Routing', 'Middleware', 'MongoDB with Mongoose'],
    quiz: [
      { text: 'Which HTTP method is idempotent and replaces a resource?', options: ['POST', 'PUT', 'PATCH', 'CONNECT'], correctIndex: 1 },
    ],
  },
];
