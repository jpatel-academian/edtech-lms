import DataLoader from 'dataloader';
import * as courseService from '../services/courseService.js';
import * as postService from '../services/postService.js';
import * as userService from '../services/userService.js';

const NO_STATS = { followersCount: 0, followingCount: 0, postsCount: 0, isFollowing: false };

/** DataLoader needs results in the same order as the requested ids. */
const inOrder = (rows, ids, fallback = null) => {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.map((id) => byId.get(id) ?? fallback);
};

/**
 * Per-request batch loaders: many `author` / `lessonCount` lookups in one query (no N+1).
 * @param {{id:string}|null} viewer The logged-in user, if any.
 */
export const createLoaders = (viewer) => ({
  user: new DataLoader(async (ids) => inOrder(await userService.findUsersByIds(ids), ids)),
  userStats: new DataLoader(async (ids) => inOrder(await userService.getUserStats(ids, viewer?.id ?? null), ids, NO_STATS)),
  course: new DataLoader(async (ids) => inOrder(await courseService.findCoursesByIds(ids), ids)),
  lessonCount: new DataLoader(async (ids) => {
    const counts = await courseService.lessonCountsByCourse(ids);
    return ids.map((id) => counts.get(id) ?? 0);
  }),
  postTags: new DataLoader(async (ids) => {
    const tags = await postService.tagsByPost(ids);
    return ids.map((id) => tags.get(id) ?? []);
  }),
  postMentions: new DataLoader(async (ids) => {
    const grouped = await postService.mentionedUserIds('post', ids);
    return ids.map((id) => grouped.get(id) ?? []);
  }),
  commentMentions: new DataLoader(async (ids) => {
    const grouped = await postService.mentionedUserIds('comment', ids);
    return ids.map((id) => grouped.get(id) ?? []);
  }),
  hasQuiz: new DataLoader(async (ids) => {
    const withQuiz = await courseService.courseIdsWithQuiz(ids);
    return ids.map((id) => withQuiz.has(id));
  }),
});
