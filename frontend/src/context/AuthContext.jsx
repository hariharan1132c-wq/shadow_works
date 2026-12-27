import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { tokenStorage } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [entranceCompleted, setEntranceCompleted] = useState(false);

  const loadSession = useCallback(async () => {
    const token = tokenStorage.getAccess();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/profile/');
      setUser(data.user);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login/', { identifier, password });
    tokenStorage.setTokens(data.accessToken, data.refreshToken);
    setEntranceCompleted(false);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      if (tokenStorage.getAccess()) {
        await api.post('/auth/logout/', { refresh: tokenStorage.getRefresh() });
      }
    } catch {
      // Ignore logout network error when clearing client session
    } finally {
      tokenStorage.clear();
      setUser(null);
      setEntranceCompleted(false);
    }
  };

  const updateUser = (nextUser) => {
    setUser(nextUser);
  };

  const markEntrancePlayed = useCallback(() => {
    setEntranceCompleted(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        entranceCompleted,
        markEntrancePlayed,
        login,
        logout,
        updateUser,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
