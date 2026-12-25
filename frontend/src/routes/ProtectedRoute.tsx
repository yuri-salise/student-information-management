import { Fragment, type FC, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <p role="status" className="grid min-h-dvh place-items-center text-muted">
        Opening your session
      </p>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;

  // Remount on a change of account, so nothing the last person loaded stays on screen
  return <Fragment key={user!.id}>{children}</Fragment>;
};
