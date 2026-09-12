import { useState, useRef, useEffect, type FC } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { useAuth, DEMO_CREDENTIALS } from '../context/AuthContext';
import type { UserRole } from '../types/auth';
import type { AcademicTerm } from '../types/academic';
import {
  Menu,
  LogOut,
  Sparkles,
  Check,
  Calendar,
  Loader2,
  ChevronDown,
} from 'lucide-react';

export interface HeaderProps {
  onMenuToggle?: () => void;
}

const roleBadgeStyles: Record<UserRole, string> = {
  ADMIN: 'bg-purple-50 text-purple-700 border-purple-200',
  REGISTRAR: 'bg-sky-50 text-sky-700 border-sky-200',
  INSTRUCTOR: 'bg-amber-50 text-amber-700 border-amber-200',
  STUDENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const ALL_ROLES: UserRole[] = ['ADMIN', 'REGISTRAR', 'INSTRUCTOR', 'STUDENT'];

export const Header: FC<HeaderProps> = ({ onMenuToggle }) => {
  const { user, logout, switchDemoAccount } = useAuth();
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<UserRole | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close role switcher when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setRoleSwitcherOpen(false);
      }
    };
    if (roleSwitcherOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [roleSwitcherOpen]);

  // Query active academic term
  const { data: currentTerm, isLoading: isTermLoading } = useQuery<AcademicTerm | null>({
    queryKey: ['academic-terms', 'current'],
    queryFn: async () => {
      try {
        return await apiClient.get<AcademicTerm, AcademicTerm>('/academic-terms/current');
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const handleRoleSelect = async (role: UserRole) => {
    if (switchingRole || user?.role === role) return;
    setSwitchingRole(role);
    try {
      await switchDemoAccount(role);
      setRoleSwitcherOpen(false);
    } finally {
      setSwitchingRole(null);
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
      {/* Left section: Hamburger button & Active Term Badge */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg lg:hidden transition cursor-pointer"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Active Term Pill */}
        {isTermLoading ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            <span className="hidden sm:inline">Loading term...</span>
          </div>
        ) : currentTerm ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold hidden sm:inline">Active Term:</span>
            <span className="truncate max-w-[140px] sm:max-w-none">{currentTerm.name}</span>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>No Active Term</span>
          </div>
        )}
      </div>

      {/* Right section: Demo Role Switcher, User Badge, Sign Out */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Role Switcher Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setRoleSwitcherOpen((prev) => !prev)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200/80 rounded-lg transition cursor-pointer"
            title="Switch demo account"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden md:inline">Demo Role:</span>
            <span className="capitalize">{user?.role?.toLowerCase()}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-indigo-500 transition-transform ${roleSwitcherOpen ? 'rotate-180' : ''}`} />
          </button>

          {roleSwitcherOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900">Switch Demo Account</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Simulate different system roles instantly
                </p>
              </div>
              <div className="p-1 space-y-1">
                {ALL_ROLES.map((role) => {
                  const creds = DEMO_CREDENTIALS[role];
                  const isCurrent = user?.role === role;
                  const isLoadingThis = switchingRole === role;

                  return (
                    <button
                      key={role}
                      type="button"
                      disabled={!!switchingRole}
                      onClick={() => handleRoleSelect(role)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs transition cursor-pointer disabled:opacity-50 ${
                        isCurrent
                          ? 'bg-indigo-50/70 text-indigo-900 font-semibold'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span>{creds.label}</span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md border ${
                              roleBadgeStyles[role]
                            }`}
                          >
                            {role}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {creds.email}
                        </div>
                      </div>

                      <div className="shrink-0 ml-2">
                        {isLoadingThis ? (
                          <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                        ) : isCurrent ? (
                          <Check className="w-4 h-4 text-indigo-600" />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Current User Badge */}
        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="text-right">
            <div className="text-xs font-semibold text-slate-800 leading-tight">
              {user?.firstName} {user?.lastName}
            </div>
            <span
              className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border leading-none mt-0.5 ${
                user?.role ? roleBadgeStyles[user.role] : 'bg-slate-100 text-slate-600'
              }`}
            >
              {user?.role}
            </span>
          </div>
        </div>

        {/* Sign Out Button */}
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 transition cursor-pointer"
          title="Sign out of your session"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
};
