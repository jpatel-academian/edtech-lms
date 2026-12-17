import { gql } from '@apollo/client';
import { PAGE_INFO } from './common.js';

export const POST_FIELDS = gql`
  fragment PostFields on Post {
    id title body createdAt likesCount commentsCount likedByMe tags
    author { id name username role }
    mentions { id username }
    course { id title }
  }
`;

export const FEED = gql`
  ${POST_FIELDS}
  query Feed($page: Int, $limit: Int) {
    feed(page: $page, limit: $limit) { posts { ...PostFields } ${PAGE_INFO} }
  }
`;

export const POSTS = gql`
  ${POST_FIELDS}
  query Posts($courseId: ID, $authorId: ID, $tag: String, $page: Int, $limit: Int) {
    posts(courseId: $courseId, authorId: $authorId, tag: $tag, page: $page, limit: $limit) { posts { ...PostFields } ${PAGE_INFO} }
  }
`;

export const MENTIONS = gql`
  ${POST_FIELDS}
  query Mentions($page: Int, $limit: Int) {
    mentions(page: $page, limit: $limit) { posts { ...PostFields } ${PAGE_INFO} }
  }
`;

export const TRENDING_TAGS = gql`
  query TrendingTags($limit: Int) { trendingTags(limit: $limit) { tag postsCount } }
`;

export const POST = gql`
  ${POST_FIELDS}
  query Post($id: ID!) { post(id: $id) { ...PostFields } }
`;

export const COMMENT_FIELDS = gql`
  fragment CommentFields on Comment {
    id postId parentId depth body createdAt
    author { id name username role }
    mentions { id username }
  }
`;

export const COMMENTS = gql`
  ${COMMENT_FIELDS}
  query Comments($postId: ID!) {
    comments(postId: $postId) { ...CommentFields }
  }
`;

export const CREATE_POST = gql`
  ${POST_FIELDS}
  mutation CreatePost($input: PostInput!) { createPost(input: $input) { ...PostFields } }
`;

export const DELETE_POST = gql`
  mutation DeletePost($id: ID!) { deletePost(id: $id) }
`;

export const ADD_COMMENT = gql`
  ${COMMENT_FIELDS}
  mutation AddComment($postId: ID!, $body: String, $parentId: ID) {
    addComment(postId: $postId, body: $body, parentId: $parentId) { ...CommentFields }
  }
`;

export const DELETE_COMMENT = gql`
  mutation DeleteComment($id: ID!) { deleteComment(id: $id) }
`;

export const TOGGLE_LIKE = gql`
  mutation ToggleLike($postId: ID!) { toggleLike(postId: $postId) { liked likesCount } }
`;
