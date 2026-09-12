import type { FC } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/auth';
import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Users,
  BookMarked,
  BookOpen,
  Calendar,
  Layers,
  ClipboardList,
  Award,
  FileText,
  GraduationCap,
  X,
  UserCheck,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  allowedRoles?: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Students',
    href: '/students',
    icon: Users,
    allowedRoles: ['ADMIN', 'REGISTRAR', 'INSTRUCTOR'],
  },
  {
    name: 'Users & Faculty',
    href: '/users',
    icon: UserCheck,
    allowedRoles: ['ADMIN', 'REGISTRAR'],
  },
  {
    name: 'Programs',
    href: '/programs',
    icon: BookMarked,
  },
  {
    name: 'Courses',
    href: '/courses',
    icon: BookOpen,
  },
  {
    name: 'Academic Terms',
    href: '/terms',
    icon: Calendar,
  },
  {
    name: 'Course Offerings',
    href: '/offerings',
    icon: Layers,
  },
  {
    name: 'Enrollments',
    href: '/enrollments',
    icon: ClipboardList,
  },
  {
    name: 'Grades',
    href: '/grades',
    icon: Award,
  },
  {
    name: 'Academic Record',
    href: '/academic-record',
    icon: FileText,
    allowedRoles: ['STUDENT', 'ADMIN', 'REGISTRAR', 'INSTRUCTOR'],
  },
];

export interface SidebarProps {
  onCloseMobile?: () => void;
}

export const Sidebar: FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user } = useAuth();

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (!item.allowedRoles) return true;
    return !!user?.role && item.allowedRoles.includes(user.role);
  });

  return (
    <aside className="flex flex-col h-full bg-maroon-dark border-r border-maroon/60 text-champagne select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-maroon/60 shrink-0 bg-canvas-surface/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-garnet to-flame flex items-center justify-center text-white shadow-md shadow-maroon/60 border border-flame/30">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold text-champagne-light tracking-tight leading-none">
              SIMS
            </div>
            <div className="text-[11px] text-champagne-muted font-medium leading-none mt-1">
              Academic Portal
            </div>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 text-champagne-muted hover:text-champagne-light hover:bg-maroon rounded-lg lg:hidden transition cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-champagne-muted/70">
          Navigation
        </div>
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.href}
              to={item.href}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-garnet text-white font-semibold shadow-xs border-l-3 border-flame pl-2.5'
                    : 'text-champagne-muted hover:text-champagne-light hover:bg-maroon/50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-colors ${
                      isActive ? 'text-white' : 'text-champagne-muted group-hover:text-champagne'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Sidebar Footer User Info */}
      <div className="p-3 border-t border-maroon/60 shrink-0 bg-canvas-surface/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-full bg-garnet text-white border border-flame/30 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            {user?.role === 'STUDENT' && user?.student?.firstName
              ? user.student.firstName[0]
              : user?.firstName?.[0] || 'U'}
            {user?.role === 'STUDENT' && user?.student?.lastName
              ? user.student.lastName[0]
              : user?.lastName?.[0] || ''}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-champagne-light truncate">
              {user?.role === 'STUDENT' && user?.student?.firstName
                ? `${user.student.firstName} ${user.student.lastName || ''}`.trim()
                : `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'}
            </div>
            <div className="text-[11px] text-flame font-semibold tracking-wide truncate">
              {user?.role}
            </div>
          </div>
        </div>
        <ThemeToggle size="sm" className="shrink-0" />
      </div>
    </aside>
  );
};
