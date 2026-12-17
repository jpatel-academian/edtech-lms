import * as followRepository from '../repositories/followRepository.js';
import * as userRepository from '../repositories/userRepository.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, toPage } from '../utils/pagination.js';
import { likePattern } from '../utils/sql.js';

/** @throws {ApiError} 404 when the user does not exist. */
export const getUser = async (id) => {
  const user = await userRepository.findById(id);
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

export const findUsersByIds = (ids) => userRepository.findByIds(ids);

/** Discover learners; optional name search. */
export const searchUsers = async ({ search, page, limit } = {}) => {
  const { page: p, limit: l, skip } = getPagination({ page, limit });
  const rows = await userRepository.search({ pattern: search ? likePattern(search) : null, limit: l, offset: skip });
  return toPage('users', rows, p, l);
};

/**
 * Users related to `userId` through `follows`.
 * @param {'followers'|'following'} kind `followers` = people following the user.
 */
export const listConnections = async (kind, userId, { page, limit } = {}) => {
  const { page: p, limit: l, skip } = getPagination({ page, limit });
  return toPage('users', await followRepository.listConnections(kind, userId, { limit: l, offset: skip }), p, l);
};

/** Follower / following / post counts and "does the viewer follow them" for many users at once. */
export const getUserStats = (ids, viewerId) => followRepository.statsForUsers(ids, viewerId);

/** Follow or unfollow. Rules (no self-follow, user must exist) are enforced by `toggle_follow()`. */
export const toggleFollow = async (followerId, followeeId) => {
  const r = await followRepository.toggle(followerId, followeeId);
  return { following: r.following, followersCount: r.followersTotal };
};

/** "People you may know": friends of friends first, then newest users. */
export const suggestUsers = async (viewerId, limit = 6) =>
  (await userRepository.suggest(viewerId, limit)).map(({ mutualCount, ...user }) => ({ user, mutualCount }));

export const updateProfile = async (userId, data) => {
  await userRepository.updateProfile(userId, data);
  return getUser(userId);
};
