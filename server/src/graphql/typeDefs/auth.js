export default `#graphql
  type User {
    id: ID!
    name: String!
    "Public handle used for @mentions (letters, digits, underscore)."
    username: String!
    "Visible only to the user themselves and admins; null for everyone else."
    email: String
    role: Role!
    bio: String
    createdAt: DateTime
    followersCount: Int!
    followingCount: Int!
    postsCount: Int!
    "Whether the logged-in user follows this user."
    isFollowing: Boolean!
  }

  type AuthPayload {
    user: User!
    token: String!
  }

  # Inputs are nullable on purpose: the API returns friendly per-field
  # messages ("Email is required") instead of GraphQL's generic type errors.
  input RegisterInput {
    name: String
    email: String
    password: String
  }

  input LoginInput {
    email: String
    password: String
  }

  extend type Query {
    me: User!
  }

  input ProfileInput {
    name: String
    username: String
    bio: String
  }

  extend type Mutation {
    updateProfile(input: ProfileInput!): User!
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
  }
`;
