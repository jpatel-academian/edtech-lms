import * as postService from '../../services/postService.js';
import { requireAuth } from '../guards.js';
import { assertIds, validateComment, validatePaging, validatePost, validateTag } from '../validation/index.js';

/** Resolve a loader's user ids into users (batched). */
const mentionedUsers = (loader) => async (parent, _, ctx) =>
  (await Promise.all((await ctx.loaders[loader].load(parent.id)).map((id) => ctx.loaders.user.load(id)))).filter(Boolean);

export default {
  Query: {
    feed: (_, args, ctx) => {
      const user = requireAuth(ctx);
      validatePaging(args);
      return postService.getFeed(user.id, args);
    },
    posts: (_, args, ctx) => {
      const user = requireAuth(ctx);
      validatePaging(args);
      if (args.courseId) assertIds({ courseId: args.courseId });
      if (args.authorId) assertIds({ authorId: args.authorId });
      const tag = args.tag ? validateTag(args.tag) : null;
      return postService.listPosts(user.id, { ...args, tag });
    },
    mentions: (_, args, ctx) => {
      const user = requireAuth(ctx);
      validatePaging(args);
      return postService.getMentions(user.id, args);
    },
    trendingTags: (_, { limit }, ctx) => {
      requireAuth(ctx);
      validatePaging({ limit });
      return postService.trendingTags(limit ?? undefined);
    },
    post: (_, { id }, ctx) => {
      const user = requireAuth(ctx);
      assertIds({ postId: id });
      return postService.getPost(user.id, id);
    },
    comments: (_, { postId }, ctx) => {
      requireAuth(ctx);
      assertIds({ postId });
      return postService.listComments(postId);
    },
  },
  Mutation: {
    createPost: (_, { input }, ctx) => {
      const user = requireAuth(ctx);
      if (input.courseId) assertIds({ courseId: input.courseId });
      return postService.createPost(user.id, validatePost(input));
    },
    deletePost: async (_, { id }, ctx) => {
      const user = requireAuth(ctx);
      assertIds({ postId: id });
      await postService.deletePost(user.id, id);
      return true;
    },
    addComment: (_, { postId, body, parentId }, ctx) => {
      const user = requireAuth(ctx);
      assertIds({ postId });
      if (parentId) assertIds({ parentId });
      return postService.addComment(user.id, postId, validateComment(body), parentId);
    },
    deleteComment: async (_, { id }, ctx) => {
      const user = requireAuth(ctx);
      assertIds({ commentId: id });
      await postService.deleteComment(user.id, id);
      return true;
    },
    toggleLike: (_, { postId }, ctx) => {
      const user = requireAuth(ctx);
      assertIds({ postId });
      return postService.toggleLike(user.id, postId);
    },
  },
  // Related records are batched per request (no N+1).
  Post: {
    author: (post, _, ctx) => ctx.loaders.user.load(post.authorId),
    course: (post, _, ctx) => (post.courseId ? ctx.loaders.course.load(post.courseId) : null),
    tags: (post, _, ctx) => ctx.loaders.postTags.load(post.id),
    mentions: mentionedUsers('postMentions'),
  },
  Comment: {
    author: (comment, _, ctx) => ctx.loaders.user.load(comment.authorId),
    mentions: mentionedUsers('commentMentions'),
  },
};
