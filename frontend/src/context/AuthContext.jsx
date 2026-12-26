import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authApi, healthApi } from '../services/crmServices';
import { setAuthToken } from '../services/api';

const AuthContext = createContext(null);
const AUTH_CHANNEL = 'scms_auth_sync';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState('checking');
  const channelRef = useRef(null);

  const refreshSession = useCallback(async () => {
    try {
      const h = await healthApi.check();
      const status = h.data?.data?.database || 'disconnected';
      setDbStatus(status);
      if (status !== 'connected') {
        setUser(null);
        return;
      }
      const res = await authApi.me();
      setUser(res.data?.data || null);
    } catch {
      setAuthToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const broadcastAuthChange = useCallback(() => {
    try {
      channelRef.current?.postMessage({ type: 'AUTH_CHANGED', at: Date.now() });
    } catch {
      // Ignore if BroadcastChannel is unavailable
    }
  }, []);

  useEffect(() => {
    refreshSession();

    // Sync active account instantly when another tab logs in or logs out
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(AUTH_CHANNEL);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        if (event.data?.type === 'AUTH_CHANGED') {
          refreshSession();
        }
      };
      return () => {
        channel.close();
        channelRef.current = null;
      };
    }
    return undefined;
  }, [refreshSession]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    if (res.data?.data?.token) {
      setAuthToken(res.data.data.token);
    }
    setUser(res.data?.data?.user || null);
    broadcastAuthChange();
    return res.data;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    // New public signups stay logged out until an Admin approves the account
    return res.data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless
    }
    setAuthToken('');
    setUser(null);
    broadcastAuthChange();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        dbStatus,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
