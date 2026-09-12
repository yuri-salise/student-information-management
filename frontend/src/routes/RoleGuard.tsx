import type { FC, ReactNode } from 'react';
import { useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/auth';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export interface RoleGuardProps {
  allowedRoles: UserRole[];
  children?: ReactNode;
}

export const RoleGuard: FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const userRole = user?.role;
  const isAllowed = !!userRole && allowedRoles.includes(userRole);

  if (!isAllowed) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-12 text-center">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
          <ShieldAlert className="w-8 h-8" aria-hidden="true" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 mb-3">
          403 Forbidden
        </div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
          Access Restricted
        </h2>
        <p className="text-sm text-slate-600 max-w-md mb-6 leading-relaxed">
          You do not have permission to view this resource with your current role of{' '}
          <span className="font-semibold text-slate-900">{userRole || 'Unknown'}</span>.
          Allowed roles for this page:{' '}
          <span className="font-medium text-slate-800">{allowedRoles.join(', ')}</span>.
        </p>
        <Button
          onClick={() => navigate('/dashboard')}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
          variant="primary"
        >
          Return to Dashboard
        </Button>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
};
