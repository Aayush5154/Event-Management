import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import {
  TOKEN_KEY,
  USER_KEY,
  authApi,
  setUnauthorizedHandler,
} from '../services/api.js';

export const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Keeps the signed-in user in one place.
 * The token and the public user fields live in localStorage, so a page refresh
 * does not sign the user out. The token is sent by the Axios interceptor.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));

  const storeSession = useCallback((nextUser, nextToken) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setToken(nextToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setToken(null);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await authApi.login({ email, password });
      storeSession(data.user, data.token);
      return data.user;
    },
    [storeSession]
  );

  /**
   * Registration returns no token, so we log in right after it succeeds.
   * The role is chosen by the backend, never by this form.
   */
  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password });
      return login({ email, password });
    },
    [login]
  );

  // A 401 from any request means the session is over.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, token, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
