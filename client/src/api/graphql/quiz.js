import { gql } from '@apollo/client';

export const QUIZ = gql`
  query Quiz($courseId: ID!) {
    quiz(courseId: $courseId) {
      id title passingScore
      questions { id text options correctIndex }
    }
  }
`;

export const SAVE_QUIZ = gql`
  mutation SaveQuiz($courseId: ID!, $input: QuizInput!) {
    saveQuiz(courseId: $courseId, input: $input) { id }
  }
`;

export const DELETE_QUIZ = gql`
  mutation DeleteQuiz($courseId: ID!) { deleteQuiz(courseId: $courseId) }
`;

export const SUBMIT_QUIZ = gql`
  mutation SubmitQuiz($courseId: ID!, $answers: [Int!]) {
    submitQuiz(courseId: $courseId, answers: $answers) {
      score total percentage passed passingScore
      results { selected correctIndex correct }
    }
  }
`;
