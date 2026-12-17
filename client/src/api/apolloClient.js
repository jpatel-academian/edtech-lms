import { ApolloClient, CombinedGraphQLErrors, HttpLink, InMemoryCache } from '@apollo/client';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { TOKEN_KEY } from '../constants/index.js';

/** Operations whose 401 must not trigger the "session expired" redirect. */
const AUTH_OPERATIONS = ['Login', 'Register', 'Me'];

/** Adds the JWT to every request. */
const authLink = new SetContextLink(({ headers }) => {
  const token = localStorage.getItem(TOKEN_KEY);
  return { headers: { ...headers, ...(token && { Authorization: `Bearer ${token}` }) } };
});

/** Expired / invalid session on a protected call -> force re-login. */
const errorLink = new ErrorLink(({ error, operation }) => {
  const unauthenticated =
    CombinedGraphQLErrors.is(error) && error.errors.some((e) => e.extensions?.code === 'UNAUTHENTICATED');
  if (unauthenticated && !AUTH_OPERATIONS.includes(operation.operationName) && localStorage.getItem(TOKEN_KEY)) {
    localStorage.removeItem(TOKEN_KEY);
    window.location.assign('/login');
  }
});

const httpLink = new HttpLink({ uri: import.meta.env.VITE_API_URL || 'http://localhost:5000/graphql' });

/** Apollo client: normalized cache, always revalidates with the server (`cache-and-network`). */
export const apolloClient = new ApolloClient({
  link: errorLink.concat(authLink).concat(httpLink),
  cache: new InMemoryCache(),
  defaultOptions: { watchQuery: { fetchPolicy: 'cache-and-network' } },
});
