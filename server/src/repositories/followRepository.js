import { many, one } from '../config/db.js';
import { USER_COLUMNS } from './userRepository.js';

/**
 * Users related to `userId` through `follows`, newest first, with a `total` column.
 * @param {'followers'|'following'} kind `followers` = people following the user.
 * @param {string} userId
 * @param {{limit: number, offset: number}} page
 */
export const listConnections = (kind, userId, { limit, offset }) => {
  const [join, filter] = kind === 'followers' ? ['f.follower_id', 'f.followee_id'] : ['f.followee_id', 'f.follower_id'];
  return many(
    `SELECT ${USER_COLUMNS}, count(*) OVER () AS total
     FROM follows f JOIN users u ON u.id = ${join}
     WHERE ${filter} = $1 ORDER BY f.created_at DESC, u.id LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
};

/** Follower / following / post counts and "does the viewer follow them" for many users at once. */
export const statsForUsers = (ids, viewerId) =>
  many(
    `SELECT u.id,
            (SELECT count(*) FROM follows f WHERE f.followee_id = u.id) AS followers_count,
            (SELECT count(*) FROM follows f WHERE f.follower_id = u.id) AS following_count,
            (SELECT count(*) FROM posts p WHERE p.author_id = u.id) AS posts_count,
            ($2::uuid IS NOT NULL AND EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = $2 AND f.followee_id = u.id)) AS is_following
     FROM users u WHERE u.id = ANY($1::uuid[])`,
    [ids, viewerId]
  );

/** Follow / unfollow through `toggle_follow()` (rules live in SQL). */
export const toggle = (followerId, followeeId) => one('SELECT * FROM toggle_follow($1, $2)', [followerId, followeeId]);
