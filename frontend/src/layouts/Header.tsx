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
import { ThemeToggle } from '../components/ui/ThemeToggle';

export interface HeaderProps {
  onMenuToggle?: () => void;
}

const roleBadgeStyles: Record<UserRole, string> = {
  ADMIN: 'bg-red-100 dark:bg-garnet text-red-900 dark:text-white border-red-300 dark:border-flame/50',
  REGISTRAR: 'bg-orange-100 dark:bg-flame/20 text-orange-900 dark:text-flame-light border-orange-300 dark:border-flame/40',
  INSTRUCTOR: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/50',
  STUDENT: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/50',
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
    <header className="sticky top-0 z-20 h-16 bg-maroon-dark/95 backdrop-blur-xs border-b border-maroon/60 px-4 sm:px-6 flex items-center justify-between text-champagne">
      {/* Left section: Hamburger button & Active Term Badge */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          className="p-2 text-champagne-muted hover:text-champagne-light hover:bg-maroon rounded-lg lg:hidden transition cursor-pointer"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Active Term Pill */}
        {isTermLoading ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-maroon/40 text-champagne-muted border border-maroon/60 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-champagne-dark" />
            <span className="hidden sm:inline">Loading term...</span>
          </div>
        ) : currentTerm ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-flame/15 text-champagne-light border border-flame/40 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-flame animate-pulse" />
            <span className="font-semibold text-flame-light hidden sm:inline">Active Term:</span>
            <span className="truncate max-w-[140px] sm:max-w-none">{currentTerm.name}</span>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-maroon/40 text-champagne-muted border border-maroon/60">
            <Calendar className="w-3.5 h-3.5 text-champagne-dark" />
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
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-champagne bg-maroon hover:bg-maroon-light border border-garnet/60 rounded-lg transition cursor-pointer shadow-xs"
            title="Switch demo account"
          >
            <Sparkles className="w-3.5 h-3.5 text-flame" />
            <span className="hidden md:inline text-champagne-muted">Demo Role:</span>
            <span className="capitalize font-bold text-champagne-light">{user?.role?.toLowerCase()}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-champagne-muted transition-transform ${roleSwitcherOpen ? 'rotate-180' : ''}`} />
          </button>

          {roleSwitcherOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-maroon-dark rounded-xl shadow-2xl border border-garnet/60 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-2 border-b border-maroon/60">
                <p className="text-xs font-bold text-champagne-light">Switch Demo Account</p>
                <p className="text-[11px] text-champagne-muted mt-0.5">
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
                          ? 'bg-garnet text-white font-semibold border-l-2 border-flame'
                          : 'hover:bg-maroon/50 text-champagne'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${isCurrent ? 'text-white' : 'text-champagne-light'}`}>
                            {creds.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md border ${
                              roleBadgeStyles[role]
                            }`}
                          >
                            {role}
                          </span>
                        </div>
                        <div className={`text-[11px] truncate mt-0.5 ${isCurrent ? 'text-white/80' : 'text-champagne-muted'}`}>
                          {creds.email}
                        </div>
                      </div>

                      <div className="shrink-0 ml-2">
                        {isLoadingThis ? (
                          <Loader2 className="w-4 h-4 text-flame animate-spin" />
                        ) : isCurrent ? (
                          <Check className="w-4 h-4 text-white" />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Theme Mode Toggle */}
        <ThemeToggle size="md" />

        {/* Current User Badge */}
        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-maroon/60">
          <div className="text-right">
            <div className="text-xs font-semibold text-champagne-light leading-tight">
              {user?.role === 'STUDENT' && user?.student?.firstName
                ? `${user.student.firstName} ${user.student.lastName || ''}`.trim()
                : `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'}
            </div>
            <span
              className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border leading-none mt-0.5 ${
                user?.role ? roleBadgeStyles[user.role] : 'bg-maroon text-champagne-muted border-maroon-dark'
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
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-champagne-muted hover:text-champagne-light hover:bg-garnet/40 rounded-lg border border-garnet/50 transition cursor-pointer"
          title="Sign out of your session"
        >
          <LogOut className="w-3.5 h-3.5 text-flame" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
};
