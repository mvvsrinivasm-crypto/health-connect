/**
 * AuthContext — manages global authentication state.
 *
 * Provides user, token, isAuthenticated, role, loading state,
 * and functions: login, register, logout.
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginUser, registerUser, logoutUser, getCurrentUser } from '../api/auth';

const AuthContext = createContext(null);

const TOKEN_KEY = 'healthconnect_token';
const USER_KEY = 'healthconnect_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem(USER_KEY);
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  // If we have a token, we don't need to block rendering the UI.
  // We can let the protected routes mount and fetch in parallel.
  // The session check will still run in the background and log out if invalid.
  const [loading, setLoading] = useState(false);

  // Sync session with backend on initial mount
  useEffect(() => {
    let isMounted = true;
    async function restoreSession() {
      if (token) {
        try {
          const response = await getCurrentUser();
          if (isMounted) {
            setUser(response.data.user);
            localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
          }
        } catch (error) {
          if (isMounted) {
            // Only log out if it's a definitive 401 Unauthorized
            if (error.response && error.response.status === 401) {
              setUser(null);
              setToken(null);
              localStorage.removeItem(TOKEN_KEY);
              localStorage.removeItem(USER_KEY);
            }
          }
        }
      }
      if (isMounted) {
        setLoading(false);
      }
    }
    restoreSession();
    return () => { isMounted = false; };
  }, []); // Run only once on mount

  const login = useCallback(async (email, password) => {
    const response = await loginUser({ email, password });
    const { user: userData, access_token } = response.data;
    setUser(userData);
    setToken(access_token);
    localStorage.setItem(TOKEN_KEY, access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    return userData;
  }, []);

  const register = useCallback(async (formData) => {
    const response = await registerUser(formData);
    const { user: userData, access_token } = response.data;
    setUser(userData);
    setToken(access_token);
    localStorage.setItem(TOKEN_KEY, access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    return userData;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore API logout error if token is already expired
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user && !!token,
    role: user?.role || null,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
