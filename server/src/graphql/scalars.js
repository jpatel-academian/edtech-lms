import { GraphQLScalarType, Kind } from 'graphql';

const toISO = (v) => new Date(v).toISOString();

/** `DateTime` scalar: Date objects <-> ISO-8601 strings. */
export const DateTime = new GraphQLScalarType({
  name: 'DateTime',
  serialize: toISO,
  parseValue: (v) => new Date(v),
  parseLiteral: (ast) => (ast.kind === Kind.STRING ? new Date(ast.value) : null),
});
