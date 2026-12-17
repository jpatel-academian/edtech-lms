import * as userService from '../../services/userService.js';
import { ROLES } from '../../constants/index.js';
import { requireAuth } from '../guards.js';
import { assertIds, validatePaging } from '../validation/index.js';

/** Use the value already on the parent, otherwise load the full user (batched). */
const userField = (key) => async (user, _, ctx) =>
  user[key] !== undefined ? user[key] : (await ctx.loaders.user.load(user.id))?.[key];

const statField = (key) => async (user, _, ctx) => (await ctx.loaders.userStats.load(user.id))[key];

/** Emails are private: only the user themselves and admins can see them. */
const emailField = (user, _, ctx) => {
  const viewer = ctx.user;
  return viewer && (viewer.id === user.id || viewer.role === ROLES.ADMIN) ? userField('email')(user, _, ctx) : null;
};

const connections = (kind) => (_, { userId, ...paging }, ctx) => {
  requireAuth(ctx);
  validatePaging(paging);
  assertIds({ userId });
  return userService.listConnections(kind, userId, paging);
};

export default {
  Query: {
    user: (_, { id }, ctx) => {
      requireAuth(ctx);
      assertIds({ userId: id });
      return userService.getUser(id);
    },
    users: (_, args, ctx) => {
      requireAuth(ctx);
      validatePaging(args);
      return userService.searchUsers(args);
    },
    suggestedUsers: (_, { limit }, ctx) => {
      const user = requireAuth(ctx);
      validatePaging({ limit });
      return userService.suggestUsers(user.id, limit ?? undefined);
    },
    followers: connections('followers'),
    following: connections('following'),
  },
  Mutation: {
    toggleFollow: (_, { userId }, ctx) => {
      const user = requireAuth(ctx);
      assertIds({ userId });
      return userService.toggleFollow(user.id, userId);
    },
  },
  User: {
    name: userField('name'),
    username: userField('username'),
    role: userField('role'),
    bio: userField('bio'),
    createdAt: userField('createdAt'),
    email: emailField,
    followersCount: statField('followersCount'),
    followingCount: statField('followingCount'),
    postsCount: statField('postsCount'),
    isFollowing: statField('isFollowing'),
  },
};
