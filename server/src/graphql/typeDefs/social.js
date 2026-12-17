export default `#graphql
  type UserPage {
    users: [User!]!
    pagination: Pagination!
  }

  type UserSuggestion {
    user: User!
    "Followed people who also follow this user."
    mutualCount: Int!
  }

  type FollowResult {
    following: Boolean!
    followersCount: Int!
  }

  extend type Query {
    user(id: ID!): User!
    "Discover learners; optional name search."
    users(search: String, page: Int, limit: Int): UserPage!
    "People you may know: friends of friends first, then newest learners."
    suggestedUsers(limit: Int): [UserSuggestion!]!
    followers(userId: ID!, page: Int, limit: Int): UserPage!
    following(userId: ID!, page: Int, limit: Int): UserPage!
  }

  extend type Mutation {
    toggleFollow(userId: ID!): FollowResult!
  }
`;
