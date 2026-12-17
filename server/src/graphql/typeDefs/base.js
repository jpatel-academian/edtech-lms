import { ENROLLMENT_STATUS, ROLES } from '../../constants/index.js';

/** Root types. Each module extends `Query` / `Mutation` in its own file. */
export default `#graphql
  type Query
  type Mutation

  "ISO-8601 date-time string."
  scalar DateTime

  # Enums are generated from constants/ so the schema never drifts from the models.
  enum Role { ${Object.values(ROLES).join(' ')} }
  enum EnrollmentStatus { ${Object.values(ENROLLMENT_STATUS).join(' ')} }

  type Pagination {
    page: Int!
    limit: Int!
    total: Int!
    pages: Int!
  }
`;
