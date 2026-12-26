import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('subash_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('subash_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('subash_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('subash_token');
    localStorage.removeItem('subash_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('subash_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/profile');
      setUser(data.user);
      localStorage.setItem('subash_user', JSON.stringify(data.user));
      return data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleExpired = () => clearSession();
    window.addEventListener('subash:auth-expired', handleExpired);
    return () => window.removeEventListener('subash:auth-expired', handleExpired);
  }, [clearSession]);

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login', {
      identifier: String(identifier || '').trim(),
      password,
    });
    localStorage.setItem('subash_token', data.token);
    localStorage.setItem('subash_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('subash_token', data.token);
    localStorage.setItem('subash_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const updateProfile = async (payload) => {
    const { data } = await api.put('/auth/profile', payload);
    setUser(data.user);
    localStorage.setItem('subash_user', JSON.stringify(data.user));
    return data.user;
  };

  const logout = () => {
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
