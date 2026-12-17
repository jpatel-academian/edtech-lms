import * as postRepository from '../repositories/postRepository.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, toPage } from '../utils/pagination.js';

/**
 * Community posts, optionally filtered by course or author.
 * @param {string} viewerId Used for `likedByMe`.
 */
export const listPosts = async (viewerId, { courseId, authorId, tag, page, limit } = {}) => {
  const { page: p, limit: l, skip } = getPagination({ page, limit });
  const rows = await postRepository.list(viewerId, { courseId: courseId ?? null, authorId: authorId ?? null, tag: tag ?? null, limit: l, offset: skip });
  return toPage('posts', rows, p, l);
};

/** Posts from people the viewer follows, plus their own (`get_feed()`). */
export const getFeed = async (viewerId, { page, limit } = {}) => {
  const { page: p, limit: l, skip } = getPagination({ page, limit });
  return toPage('posts', await postRepository.feed(viewerId, { limit: l, offset: skip }), p, l);
};

/** Posts where the viewer is @mentioned (post text or a comment on it). */
export const getMentions = async (viewerId, { page, limit } = {}) => {
  const { page: p, limit: l, skip } = getPagination({ page, limit });
  return toPage('posts', await postRepository.mentioning(viewerId, { limit: l, offset: skip }), p, l);
};

/** Most used hashtags of the last week. */
export const trendingTags = (limit = 10) => postRepository.trendingTags(limit, 7);

/** Hashtags per post, for the DataLoader. */
export const tagsByPost = async (postIds) =>
  new Map((await postRepository.tagsForPosts(postIds)).map((r) => [r.postId, r.tags]));

/** Mentioned user ids grouped by post id (`kind` = 'post') or comment id (`kind` = 'comment'). */
export const mentionedUserIds = async (kind, ids) => {
  const rows = kind === 'post' ? await postRepository.mentionsForPosts(ids) : await postRepository.mentionsForComments(ids);
  const grouped = new Map();
  rows.forEach((r) => grouped.set(r.postId ?? r.commentId, [...(grouped.get(r.postId ?? r.commentId) ?? []), r.userId]));
  return grouped;
};

/** @throws {ApiError} 404 when the post does not exist. */
export const getPost = async (viewerId, id) => {
  const post = await postRepository.findById(viewerId, id);
  if (!post) throw ApiError.notFound('Post not found');
  return post;
};

/** Create a post. Course-tag rules (enrolled or admin) are enforced by `create_post()`. */
export const createPost = async (authorId, input) => getPost(authorId, await postRepository.create(authorId, input));

export const deletePost = (actorId, id) => postRepository.remove(actorId, id);

/** @throws {ApiError} 404 when the post does not exist. */
export const listComments = async (postId) => {
  const [found, comments] = await Promise.all([postRepository.exists(postId), postRepository.listComments(postId)]);
  if (!found) throw ApiError.notFound('Post not found');
  return comments;
};

/** Add a comment, or a reply when `parentId` is given (same post, at most 4 levels; checked in SQL). */
export const addComment = async (authorId, postId, body, parentId) =>
  postRepository.findComment(postId, await postRepository.addComment(authorId, postId, body, parentId));

export const deleteComment = (actorId, id) => postRepository.removeComment(actorId, id);

/** Like / unlike. Counter is kept by a trigger. */
export const toggleLike = async (userId, postId) => {
  const r = await postRepository.toggleLike(userId, postId);
  return { liked: r.liked, likesCount: r.total };
};
