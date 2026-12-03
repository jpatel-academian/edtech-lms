import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services.js';
import { ROLES, TOKEN_KEY } from '../constants/index.js';

const AuthContext = createContext(null);

/**
 * Provides `{ user, loading, isAdmin, login, register, logout }` to the app.
 * Restores the session from the stored JWT on first load.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    authApi.me()
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const persist = useCallback(({ user: u, token }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    return u;
  }, []);

  const login = useCallback(async (creds) => persist(await authApi.login(creds)), [persist]);
  const register = useCallback(async (body) => persist(await authApi.register(body)), [persist]);
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === ROLES.ADMIN, login, register, logout }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** @returns {ReturnType<typeof AuthProvider>['props']['value']} */
export const useAuth = () => useContext(AuthContext);
