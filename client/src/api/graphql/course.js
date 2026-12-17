import { gql } from '@apollo/client';
import { PAGE_INFO } from './common.js';

// The list asks only for what a card shows; the detail query asks for more.
export const COURSES = gql`
  query Courses($search: String, $level: String, $page: Int, $limit: Int) {
    courses(search: $search, level: $level, page: $page, limit: $limit) {
      courses { id title description category level lessonCount }
      ${PAGE_INFO}
    }
  }
`;

export const COURSE = gql`
  query Course($id: ID!) {
    course(id: $id) {
      id title description category level lessonCount hasQuiz
      instructor { name }
    }
  }
`;

export const CREATE_COURSE = gql`
  mutation CreateCourse($input: CourseInput!) {
    createCourse(input: $input) { id title }
  }
`;

export const UPDATE_COURSE = gql`
  mutation UpdateCourse($id: ID!, $input: CourseInput!) {
    updateCourse(id: $id, input: $input) { id title }
  }
`;

export const DELETE_COURSE = gql`
  mutation DeleteCourse($id: ID!) { deleteCourse(id: $id) }
`;
