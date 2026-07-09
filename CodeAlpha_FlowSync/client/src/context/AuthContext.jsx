import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/endpoints';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem('flowsync_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await authApi.getMe();
      setUser(data.user);
      setWorkspaces(data.workspaces);
      connectSocket();
    } catch (err) {
      localStorage.removeItem('flowsync_token');
      localStorage.removeItem('flowsync_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (credentials) => {
    const { data } = await authApi.login(credentials);
    localStorage.setItem('flowsync_token', data.token);
    localStorage.setItem('flowsync_user', JSON.stringify(data.user));
    setUser(data.user);
    connectSocket();
    await loadMe();
    return data;
  };

  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    localStorage.setItem('flowsync_token', data.token);
    localStorage.setItem('flowsync_user', JSON.stringify(data.user));
    setUser(data.user);
    connectSocket();
    await loadMe();
    return data;
  };

  const logout = () => {
    localStorage.removeItem('flowsync_token');
    localStorage.removeItem('flowsync_user');
    disconnectSocket();
    setUser(null);
    setWorkspaces([]);
  };

  return (
    <AuthContext.Provider value={{ user, workspaces, loading, login, register, logout, refresh: loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
