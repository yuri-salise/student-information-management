import type { FC, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/auth';
import { ROLE_LABELS } from '../utils';

export interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export const RoleGuard: FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { user } = useAuth();
  if (user && allowedRoles.includes(user.role)) return children;

  return (
    <div className="mx-auto max-w-md py-20">
      <h1 className="text-2xl font-semibold tracking-tight">You cannot open this page</h1>
      <p className="mt-2 text-muted">
        {user && `You are signed in as ${ROLE_LABELS[user.role].toLowerCase()}. `}
        If you need access, ask the registrar&rsquo;s office.
      </p>
      <Link to="/dashboard" className="mt-5 inline-block font-medium text-accent-text underline">
        Go to the dashboard
      </Link>
    </div>
  );
};
