import { DateTime } from '../scalars.js';
import auth from './auth.js';
import course from './course.js';
import lesson from './lesson.js';
import enrollment from './enrollment.js';
import quiz from './quiz.js';
import dashboard from './dashboard.js';
import post from './post.js';
import social from './social.js';

/** Merge per-module resolver maps (Query / Mutation / types) into one. */
const merge = (...maps) =>
  maps.reduce((acc, map) => {
    Object.entries(map).forEach(([type, fields]) => {
      acc[type] = { ...(acc[type] || {}), ...fields };
    });
    return acc;
  }, {});

export default { DateTime, ...merge(auth, course, lesson, enrollment, quiz, dashboard, post, social) };
