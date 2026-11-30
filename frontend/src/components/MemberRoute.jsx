import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AccountSuspendedScreen from './AccountSuspendedScreen';

const MemberRoute = ({ children, requiredRole = '' }) => {
  const { user, membership, isAdmin, isVolunteer, isSuspended, suspendedReason, logout, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return <div className="route-loading">Verifying authentication...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  if (isSuspended) {
    return (
      <AccountSuspendedScreen
        reason={suspendedReason}
        onLogout={() => {
          logout();
          navigate('/login', { replace: true });
        }}
      />
    );
  }

  const role = user.role?.toLowerCase();
  if (role === 'member' || role === 'volunteer' || role === 'general_volunteer' || role === 'general volunteer') {
    const mStatus = membership?.status;
    if (
      user.accountStatus === 'Pending' ||
      (mStatus && !['Active', 'Approved'].includes(mStatus))
    ) {
      return <Navigate to="/login" replace />;
    }
  }

  if (requiredRole === 'volunteer' && !isVolunteer) {
    return <Navigate to="/member" replace />;
  }
  if (requiredRole === 'member' && isVolunteer) {
    return <Navigate to="/volunteer" replace />;
  }

  return children;
};

export default MemberRoute;
