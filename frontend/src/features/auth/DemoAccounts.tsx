import type { FC, ReactNode } from 'react';
import type { UserRole } from '../../types/auth';
import { DEMO_CREDENTIALS } from '../../context/AuthContext';
import { Shield, GraduationCap, UserCheck, BookOpen, Loader2 } from 'lucide-react';

interface Props {
  onSelect: (role: UserRole) => void;
  loadingRole?: UserRole | null;
  disabled?: boolean;
}

export const DemoAccounts: FC<Props> = ({ onSelect, loadingRole, disabled = false }) => {
  const roleIcons: Record<UserRole, ReactNode> = {
    ADMIN: <Shield className="w-4 h-4 text-rose-600 shrink-0" />,
    REGISTRAR: <UserCheck className="w-4 h-4 text-amber-600 shrink-0" />,
    INSTRUCTOR: <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />,
    STUDENT: <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0" />,
  };

  const isButtonDisabled = disabled || !!loadingRole;

  return (
    <div className="mt-6 border-t border-slate-200 pt-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Demo Accounts (One-Click Login)
      </p>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(DEMO_CREDENTIALS) as UserRole[]).map((role) => {
          const item = DEMO_CREDENTIALS[role];
          const isCurrentLoading = loadingRole === role;
          return (
            <button
              key={role}
              type="button"
              onClick={() => onSelect(role)}
              disabled={isButtonDisabled}
              className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 transition text-left text-xs font-medium text-slate-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {isCurrentLoading ? (
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
              ) : (
                roleIcons[role]
              )}
              <div className="truncate">
                <span className="block font-semibold text-slate-900 truncate">{item.label}</span>
                <span className="block text-[10px] text-slate-500 truncate">{item.email}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
