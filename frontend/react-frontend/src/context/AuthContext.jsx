import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { registerAuthContext } from '../api/index.js';

const AuthContext = createContext(null);

const TOKEN_KEY = 'omninexus_token';
const USER_KEY  = 'omninexus_user';

export function AuthProvider({ children }) {
  // Initialise from sessionStorage so page refresh doesn't log the user out
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || null);
  const [user,  setUser]  = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(USER_KEY)); } catch { return null; }
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  // Keep sessionStorage in sync whenever token / user changes
  useEffect(() => {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else        sessionStorage.removeItem(TOKEN_KEY);
  }, [token]);

  useEffect(() => {
    if (user) sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    else       sessionStorage.removeItem(USER_KEY);
  }, [user]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }, []);

  // Register with the API helper so 401s auto-logout
  useEffect(() => {
    registerAuthContext({ logout });
  }, [logout]);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      setToken(data.data.access_token);
      setUser(data.data.user);
      return data.data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, password_confirmation: password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      setToken(data.data.access_token);
      setUser(data.data.user);
      return data.data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshToken = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.data.access_token);
        setUser(data.data.user);
      } else {
        logout();
      }
    } catch {
      logout();
    }
  }, [token, logout]);

  // Auto-refresh 5 minutes before 24h expiry
  useEffect(() => {
    if (!token) return;
    const timer = setTimeout(refreshToken, (24 * 60 - 5) * 60 * 1000);
    return () => clearTimeout(timer);
  }, [token, refreshToken]);

  const value = {
    token,
    user,
    loading,
    error,
    isAuthenticated: !!token,
    isManager:   user?.role === 'store_manager' || user?.role === 'developer',
    isDeveloper: user?.role === 'developer',
    login,
    register,
    logout,
    refreshToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
