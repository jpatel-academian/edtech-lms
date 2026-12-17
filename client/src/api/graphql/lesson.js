import { gql } from '@apollo/client';

export const LESSONS = gql`
  query Lessons($courseId: ID!) {
    lessons(courseId: $courseId) { id title content videoUrl order }
  }
`;

export const CREATE_LESSON = gql`
  mutation CreateLesson($courseId: ID!, $input: LessonInput!) {
    createLesson(courseId: $courseId, input: $input) { id }
  }
`;

export const UPDATE_LESSON = gql`
  mutation UpdateLesson($courseId: ID!, $lessonId: ID!, $input: LessonInput!) {
    updateLesson(courseId: $courseId, lessonId: $lessonId, input: $input) { id }
  }
`;

export const DELETE_LESSON = gql`
  mutation DeleteLesson($courseId: ID!, $lessonId: ID!) {
    deleteLesson(courseId: $courseId, lessonId: $lessonId)
  }
`;

export const COMPLETE_LESSON = gql`
  mutation CompleteLesson($courseId: ID!, $lessonId: ID!) {
    completeLesson(courseId: $courseId, lessonId: $lessonId) { progress status completedLessons }
  }
`;
