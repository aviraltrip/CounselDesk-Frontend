import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AccountRole } from '../api/contracts/e1';
import { CardSkeleton } from '../components/Skeletons';
import { useAuth } from './AuthContext';

export const RequireRole: React.FC<{ roles: AccountRole[] }> = ({ roles }) => {
  const { account, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <CardSkeleton lines={4} />
      </div>
    );
  }

  if (!account) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!roles.includes(account.role)) {
    return <Navigate to="/forbidden" replace />;
  }

  return <Outlet />;
};
