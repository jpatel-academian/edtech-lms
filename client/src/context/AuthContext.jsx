import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { LOGIN, ME, REGISTER } from '../api/graphql/index.js';
import { ROLES, TOKEN_KEY } from '../constants/index.js';

const AuthContext = createContext(null);

/**
 * Provides `{ user, loading, isAdmin, login, register, logout, updateUser }` to the app.
 * Restores the session from the stored JWT on first load.
 */
export function AuthProvider({ children }) {
  const client = useApolloClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    client.query({ query: ME, fetchPolicy: 'network-only' })
      .then(({ data }) => setUser(data.me))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, [client]);

  const persist = useCallback(({ user: u, token }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    return u;
  }, []);

  const login = useCallback(async (input) => {
    const { data } = await client.mutate({ mutation: LOGIN, variables: { input } });
    return persist(data.login);
  }, [client, persist]);

  const register = useCallback(async (input) => {
    const { data } = await client.mutate({ mutation: REGISTER, variables: { input } });
    return persist(data.register);
  }, [client, persist]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    client.clearStore();
  }, [client]);

  /** Merge changed fields (e.g. after editing the profile) into the logged-in user. */
  const updateUser = useCallback((patch) => setUser((u) => ({ ...u, ...patch })), []);

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === ROLES.ADMIN, login, register, logout, updateUser }),
    [user, loading, login, register, logout, updateUser]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** @returns {ReturnType<typeof AuthProvider>['props']['value']} */
export const useAuth = () => useContext(AuthContext);
