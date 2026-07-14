import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { API_URL } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('hostel_token'));
  const [admin, setAdmin] = useState(() => {
    const saved = localStorage.getItem('hostel_admin');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);

  const checkSetupStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/setup/status`);
      const data = await res.json();
      if (data.success) {
        setSetupRequired(data.setupRequired);
        return data.setupRequired;
      }
    } catch (err) {
      console.error('Failed to check setup status:', err);
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setAdmin(null);
    localStorage.removeItem('hostel_token');
    localStorage.removeItem('hostel_admin');
  }, []);

  // Verify setup and token on mount
  useEffect(() => {
    const initAuth = async () => {
      // 1. Verify if database setup is required
      const needsSetup = await checkSetupStatus();
      
      // 2. If database is ready, check auth token
      if (!needsSetup && token) {
        try {
          const res = await fetch(`${API_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setAdmin(data.data || data); // handle wrapped data properly
            localStorage.setItem('hostel_admin', JSON.stringify(data.data || data));
          } else {
            logout();
          }
        } catch (err) {
          logout();
        }
      }
      setCheckingSetup(false);
      setLoading(false);
    };

    initAuth();
  }, [token, checkSetupStatus, logout]);

  const login = useCallback((newToken, adminData) => {
    setToken(newToken);
    setAdmin(adminData);
    localStorage.setItem('hostel_token', newToken);
    localStorage.setItem('hostel_admin', JSON.stringify(adminData));
  }, []);

  return (
    <AuthContext.Provider value={{ 
      token, 
      admin, 
      loading, 
      login, 
      logout, 
      isAuthenticated: !!token,
      setupRequired,
      checkingSetup,
      checkSetupStatus
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
