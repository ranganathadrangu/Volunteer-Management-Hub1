import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [volunteer, setVolunteer] = useState(null);
  const [summary, setSummary] = useState(null);
  const [status, setStatus] = useState('loading');

  const applySession = useCallback((data = {}) => {
    setUser(data.user || null);
    setVolunteer(data.volunteer || null);
    setSummary(data.summary || null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/auth/me');
      applySession(data);
      return data;
    } catch {
      applySession({});
      return null;
    } finally {
      setStatus('ready');
    }
  }, [applySession]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handleUnauthorized = () => applySession({});
    window.addEventListener('kinetik:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('kinetik:unauthorized', handleUnauthorized);
  }, [applySession]);

  const login = useCallback(
    async (identifier, password) => {
      const data = await api.post('/auth/login', { identifier, password });
      applySession(data);
      setStatus('ready');
      return data;
    },
    [applySession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await api.post('/auth/register', payload);
      applySession(data);
      setStatus('ready');
      return data;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout', {});
    } finally {
      applySession({});
      setStatus('ready');
    }
  }, [applySession]);

  const value = useMemo(
    () => ({
      user,
      volunteer,
      summary,
      status,
      refresh,
      login,
      register,
      logout,
      isAdmin: user?.role === 'admin',
    }),
    [user, volunteer, summary, status, refresh, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
