import { gql } from '@apollo/client';
import { PAGE_INFO } from './common.js';

export const USER_CARD_FIELDS = gql`
  fragment UserCardFields on User {
    id name username role bio followersCount isFollowing
  }
`;

export const PROFILE = gql`
  query Profile($id: ID!) {
    user(id: $id) {
      id name username email role bio createdAt followersCount followingCount postsCount isFollowing
    }
  }
`;

export const USERS = gql`
  ${USER_CARD_FIELDS}
  query Users($search: String, $page: Int, $limit: Int) {
    users(search: $search, page: $page, limit: $limit) { users { ...UserCardFields } ${PAGE_INFO} }
  }
`;

export const FOLLOWERS = gql`
  ${USER_CARD_FIELDS}
  query Followers($userId: ID!, $page: Int, $limit: Int) {
    followers(userId: $userId, page: $page, limit: $limit) { users { ...UserCardFields } ${PAGE_INFO} }
  }
`;

export const FOLLOWING = gql`
  ${USER_CARD_FIELDS}
  query Following($userId: ID!, $page: Int, $limit: Int) {
    following(userId: $userId, page: $page, limit: $limit) { users { ...UserCardFields } ${PAGE_INFO} }
  }
`;

export const TOGGLE_FOLLOW = gql`
  mutation ToggleFollow($userId: ID!) { toggleFollow(userId: $userId) { following followersCount } }
`;

export const SUGGESTED_USERS = gql`
  ${USER_CARD_FIELDS}
  query SuggestedUsers($limit: Int) {
    suggestedUsers(limit: $limit) { mutualCount user { ...UserCardFields } }
  }
`;
