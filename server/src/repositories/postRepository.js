import { many, one } from '../config/db.js';


/**
 * Posts (newest first) through `post_rows()`, with a `total` column for pagination.
 * @param {string} viewerId Used for `liked_by_me`.
 * @param {{courseId: string|null, authorId: string|null, tag: string|null, limit: number, offset: number}} q
 */
export const list = (viewerId, { courseId, authorId, tag, limit, offset }) =>
  many(
    `SELECT r.*, count(*) OVER () AS total FROM post_rows($1) r
     WHERE ($2::uuid IS NULL OR r.course_id = $2) AND ($3::uuid IS NULL OR r.author_id = $3)
       AND ($4::text IS NULL OR EXISTS (
         SELECT 1 FROM post_hashtags ph JOIN hashtags h ON h.id = ph.hashtag_id
         WHERE ph.post_id = r.id AND h.tag = $4))
     ORDER BY r.created_at DESC, r.id LIMIT $5 OFFSET $6`,
    [viewerId, courseId, authorId, tag, limit, offset]
  );

/** The viewer's own posts and those of people they follow, through `get_feed()`. */
export const feed = (viewerId, { limit, offset }) => many('SELECT * FROM get_feed($1, $2, $3)', [viewerId, limit, offset]);

/** Posts where the viewer is @mentioned (in the post or in a comment on it), through `get_mentions()`. */
export const mentioning = (viewerId, { limit, offset }) => many('SELECT * FROM get_mentions($1, $2, $3)', [viewerId, limit, offset]);

/** Most used hashtags in the last `days` days, through `trending_hashtags()`. */
export const trendingTags = (limit, days) => many('SELECT tag, posts_count FROM trending_hashtags($1, $2)', [limit, days]);

/** `{ postId, tags[] }` rows for many posts at once. */
export const tagsForPosts = (postIds) =>
  many(
    `SELECT ph.post_id, array_agg(h.tag ORDER BY h.tag) AS tags
     FROM post_hashtags ph JOIN hashtags h ON h.id = ph.hashtag_id
     WHERE ph.post_id = ANY($1::uuid[]) GROUP BY ph.post_id`,
    [postIds]
  );

/** `{ postId, userId }` rows: who is mentioned in each post. */
export const mentionsForPosts = (postIds) =>
  many('SELECT post_id, user_id FROM post_mentions WHERE post_id = ANY($1::uuid[]) ORDER BY user_id', [postIds]);

/** `{ commentId, userId }` rows: who is mentioned in each comment. */
export const mentionsForComments = (commentIds) =>
  many('SELECT comment_id, user_id FROM comment_mentions WHERE comment_id = ANY($1::uuid[]) ORDER BY user_id', [commentIds]);

export const findById = (viewerId, id) => one('SELECT * FROM post_rows($1) WHERE id = $2', [viewerId, id]);

export const exists = async (id) => Boolean(await one('SELECT 1 AS ok FROM posts WHERE id = $1', [id]));

/** Create a post through `create_post()` (course-tag rules live in SQL). Returns the new id. */
export const create = async (authorId, { title, body, courseId }) =>
  (await one('SELECT create_post($1, $2, $3, $4) AS id', [authorId, title, body, courseId ?? null])).id;

export const remove = (actorId, id) => one('SELECT delete_post($1, $2)', [actorId, id]);

/** A post's comments as a flattened tree (replies right after their parent, with `depth`), through `comment_thread()`. */
export const listComments = (postId) => many('SELECT * FROM comment_thread($1)', [postId]);

export const findComment = (postId, id) => one('SELECT * FROM comment_thread($1) WHERE id = $2', [postId, id]);

/** Add a comment (or a reply when `parentId` is given) through `add_comment()`. Returns the new id. */
export const addComment = async (authorId, postId, body, parentId) =>
  (await one('SELECT add_comment($1, $2, $3, $4) AS id', [authorId, postId, body, parentId ?? null])).id;

export const removeComment = (actorId, id) => one('SELECT delete_comment($1, $2)', [actorId, id]);

/** Like / unlike through `toggle_like()`; returns the raw result row. */
export const toggleLike = (userId, postId) => one('SELECT * FROM toggle_like($1, $2)', [userId, postId]);
