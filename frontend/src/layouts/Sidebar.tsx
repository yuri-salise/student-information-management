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
} from 'lucide-react';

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
    <aside className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold text-slate-900 tracking-tight leading-none">
              SIMS
            </div>
            <div className="text-[11px] text-slate-500 font-medium leading-none mt-1">
              Academic Portal
            </div>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg lg:hidden transition cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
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
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-colors ${
                      isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'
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
      <div className="p-3 border-t border-slate-200 shrink-0 bg-slate-50/50">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
            {user?.firstName?.[0] || 'U'}
            {user?.lastName?.[0] || ''}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-800 truncate">
              {user?.firstName} {user?.lastName}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {user?.role}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
