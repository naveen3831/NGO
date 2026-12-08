import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import API from '../services/api';
import { useRealtimeRefresh } from './SocketContext';

const AuthContext = createContext();

const checkAccountSuspended = (u, m, flag) => {
  if (flag === true) return true;
  if (!u || u.email === 'admin@gmail.com') return false;
  return Boolean(
    u.isActive === false ||
      u.accountStatus?.toLowerCase() === 'inactive' ||
      m?.status === 'Suspended'
  );
};

const isAdminAccountRole = (role) => {
  const lower = (role || '').toLowerCase();
  return (
    lower === 'admin' ||
    lower === 'super admin' ||
    lower === 'super_admin' ||
    lower === 'staff coordinator' ||
    lower === 'staff_coordinator' ||
    lower === 'staff'
  );
};

const sameJson = (a, b) => {
  if (a === b) return true;
  try {
    return JSON.stringify(a || null) === JSON.stringify(b || null);
  } catch {
    return false;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [membership, setMembership] = useState(null);
  const [suspendedOverride, setSuspendedOverride] = useState(false);
  const [suspendedReason, setSuspendedReason] = useState('');
  const [loading, setLoading] = useState(true);

  const syncFromMeResponse = useCallback((data) => {
    if (!data?.user) return;
    setUser((prev) => (sameJson(prev, data.user) ? prev : data.user));
    setMembership((prev) => {
      const next = data.membership || null;
      return sameJson(prev, next) ? prev : next;
    });
    const suspended = checkAccountSuspended(data.user, data.membership, data.isSuspended);
    setSuspendedOverride((prev) => (prev === suspended ? prev : suspended));
    const nextReason = suspended ? data.membership?.remarks || data.user.accessReason || '' : '';
    setSuspendedReason((prev) => (prev === nextReason ? prev : nextReason));
  }, []);

  // Validate HttpOnly JWT & MongoDB session directly from backend on boot (zero frontend storage)
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        localStorage.removeItem('token');
        localStorage.removeItem('userInfo');
      } catch {
        // Ignore storage errors
      }

      try {
        const { data } = await API.get('/auth/me');
        syncFromMeResponse(data);
      } catch (err) {
        if (err.response?.status === 401) {
          setUser(null);
          setMembership(null);
          setSuspendedOverride(false);
          setSuspendedReason('');
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, [syncFromMeResponse]);

  // Listen for session-expired events from API interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      setMembership(null);
      setSuspendedOverride(false);
      setSuspendedReason('');
    };
    window.addEventListener('ngo:session-expired', handleSessionExpired);
    return () => window.removeEventListener('ngo:session-expired', handleSessionExpired);
  }, []);

  // Refresh profile & membership strictly from backend
  const refreshProfile = useCallback(async () => {
    try {
      const { data } = await API.get('/auth/me');
      syncFromMeResponse(data);
    } catch (err) {
      if (err.response?.status === 401) {
        setUser(null);
        setMembership(null);
        setSuspendedOverride(false);
        setSuspendedReason('');
      }
    }
  }, [syncFromMeResponse]);

  // Keep member/volunteer sessions synced for suspension without disturbing Admin Dashboard state
  useEffect(() => {
    if (!user || user.email === 'admin@gmail.com' || isAdminAccountRole(user.role)) {
      return undefined;
    }

    const handleSuspendedEvent = (e) => {
      setSuspendedOverride(true);
      if (e.detail?.reason) {
        setSuspendedReason(e.detail.reason);
      }
      refreshProfile();
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshProfile();
      }
    };

    window.addEventListener('ngo:account-suspended', handleSuspendedEvent);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const pollTimer = setInterval(refreshProfile, 8000);

    return () => {
      window.removeEventListener('ngo:account-suspended', handleSuspendedEvent);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      clearInterval(pollTimer);
    };
  }, [user?._id, user?.email, user?.role, refreshProfile]);

  useRealtimeRefresh(['members', 'memberships', 'users', 'profile'], () => {
    refreshProfile();
  });

  // Unified role-based login handler (auto-detects Admin, Volunteer, or Member)
  const login = async (identifier, password) => {
    try {
      const { data } = await API.post('/auth/login', { identifier, password });
      setUser(data);
      setMembership(data.membership || null);
      setSuspendedOverride(false);
      setSuspendedReason('');
      return data;
    } catch (err) {
      if (err.response?.status !== 404) {
        throw err;
      }

      // Fallback if older backend instance hasn't been restarted yet
      const lower = identifier.trim().toLowerCase();
      if (lower === 'admin' || lower === 'admin@gmail.com') {
        return adminLogin(lower === 'admin' ? 'admin@gmail.com' : identifier.trim(), password);
      }

      try {
        return await memberLogin(identifier, password);
      } catch (memberErr) {
        if (memberErr.response?.status === 403) throw memberErr;
        return adminLogin(identifier, password);
      }
    }
  };

  // Admin login handler (sets HttpOnly JWT + MongoDB session cookies)
  const adminLogin = async (email, password) => {
    const { data } = await API.post('/auth/admin/login', { email, password });
    setUser(data);
    setSuspendedOverride(false);
    setSuspendedReason('');
    return data;
  };

  // Member/Volunteer login handler (sets HttpOnly JWT + MongoDB session cookies)
  const memberLogin = async (identifier, password, role = '') => {
    const { data } = await API.post('/auth/member/login', {
      identifier,
      password,
      ...(role ? { role } : {}),
    });
    setUser(data);
    setMembership(data.membership || null);
    setSuspendedOverride(false);
    setSuspendedReason('');
    return data;
  };

  // Member / Volunteer registration (requires admin approval before login)
  const registerMember = async (formData) => {
    const { data } = await API.post('/auth/register', formData);
    return data;
  };

  // Update logged-in user's portrait image across session & components
  const updateAvatar = async (avatarDataUrl) => {
    const { data } = await API.patch('/auth/avatar', { avatar: avatarDataUrl });
    setUser((prev) => ({ ...(prev || {}), ...(data.user || {}), avatar: data.avatar ?? avatarDataUrl }));
    return data;
  };

  // Logout (revokes server-side MongoDB session & clears HttpOnly cookies)
  const logout = () => {
    API.post('/auth/logout').catch(() => {});
    setUser(null);
    setMembership(null);
    setSuspendedOverride(false);
    setSuspendedReason('');
  };

  const isSuspended = checkAccountSuspended(user, membership, suspendedOverride);

  return (
    <AuthContext.Provider
      value={{
        user,
        membership,
        isSuspended,
        suspendedReason,
        isAdmin: Boolean(
          user && !isSuspended && isAdminAccountRole(user.role)
        ),
        isVolunteer: Boolean(
          user &&
          ['volunteer', 'general volunteer', 'general_volunteer'].includes(
            user.role?.toLowerCase()
          )
        ),
        isMember: Boolean(
          user &&
          ['member', 'volunteer', 'staff', 'general volunteer', 'general_volunteer'].includes(
            user.role?.toLowerCase()
          )
        ),
        loading,
        login,
        adminLogin,
        memberLogin,
        registerMember,
        refreshProfile,
        updateAvatar,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
