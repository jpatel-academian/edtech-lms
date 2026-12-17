export default `#graphql
  type Post {
    id: ID!
    title: String!
    body: String!
    author: User!
    "Course the post is tagged to (optional)."
    course: Course
    likesCount: Int!
    commentsCount: Int!
    likedByMe: Boolean!
    "Lower-case hashtags found in the title and body (without '#')."
    tags: [String!]!
    "Users @mentioned in the title or body."
    mentions: [User!]!
    createdAt: DateTime!
  }

  type PostPage {
    posts: [Post!]!
    pagination: Pagination!
  }

  type Comment {
    id: ID!
    postId: ID!
    "Comment this one replies to (null for top-level comments)."
    parentId: ID
    "Nesting level: 0 for top-level comments."
    depth: Int!
    body: String!
    author: User!
    mentions: [User!]!
    createdAt: DateTime!
  }

  type TagCount {
    tag: String!
    postsCount: Int!
  }

  type LikeResult {
    liked: Boolean!
    likesCount: Int!
  }

  input PostInput {
    title: String
    body: String
    courseId: ID
  }

  extend type Query {
    "Posts from people I follow, plus my own."
    feed(page: Int, limit: Int): PostPage!
    "Community posts, optionally filtered by course or author."
    posts(courseId: ID, authorId: ID, tag: String, page: Int, limit: Int): PostPage!
    "Posts where I am @mentioned (in the post or in a comment on it)."
    mentions(page: Int, limit: Int): PostPage!
    "Most used hashtags of the last 7 days."
    trendingTags(limit: Int): [TagCount!]!
    post(id: ID!): Post!
    "A post's comments as a tree, flattened in display order (each reply right after its parent)."
    comments(postId: ID!): [Comment!]!
  }

  extend type Mutation {
    createPost(input: PostInput!): Post!
    deletePost(id: ID!): Boolean!
    addComment(postId: ID!, body: String, parentId: ID): Comment!
    deleteComment(id: ID!): Boolean!
    toggleLike(postId: ID!): LikeResult!
  }
`;
