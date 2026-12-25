import type { FC } from 'react';
import { NavLink } from 'react-router-dom';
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
  X,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { STAFF_ROLES, MANAGER_ROLES, RECORD_ROLES, type UserRole } from '../types/auth';
import { Wordmark } from './Wordmark';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  group?: 'Records' | 'Catalogue';
  allowedRoles?: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  {
    name: 'Students',
    href: '/students',
    icon: Users,
    group: 'Records',
    allowedRoles: STAFF_ROLES,
  },
  { name: 'Enrollments', href: '/enrollments', icon: ClipboardList, group: 'Records' },
  { name: 'Grades', href: '/grades', icon: Award, group: 'Records' },
  {
    name: 'Academic record',
    href: '/academic-record',
    icon: FileText,
    group: 'Records',
    allowedRoles: RECORD_ROLES,
  },
  {
    name: 'Users and faculty',
    href: '/users',
    icon: UserCheck,
    group: 'Records',
    allowedRoles: MANAGER_ROLES,
  },
  { name: 'Course offerings', href: '/offerings', icon: Layers, group: 'Catalogue' },
  { name: 'Courses', href: '/courses', icon: BookOpen, group: 'Catalogue' },
  { name: 'Programs', href: '/programs', icon: BookMarked, group: 'Catalogue' },
  { name: 'Academic terms', href: '/terms', icon: Calendar, group: 'Catalogue' },
];

export interface SidebarProps {
  onCloseMobile?: () => void;
}

export const Sidebar: FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user } = useAuth();
  const visible = NAV_ITEMS.filter(
    (item) => !item.allowedRoles || (!!user && item.allowedRoles.includes(user.role)),
  );

  return (
    <div className="flex h-full flex-col border-r border-line bg-surface">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
        <Wordmark />
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="-mr-2 grid size-9 place-items-center rounded-md text-muted hover:bg-sunken"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        {[undefined, 'Records', 'Catalogue'].map((group) => (
          <div key={group ?? 'top'} className="mb-5">
            {group && <p className="px-3 pb-1.5 text-xs text-muted">{group}</p>}
            <ul className="space-y-0.5">
              {visible
                .filter((item) => item.group === group)
                .map(({ name, href, icon: Icon }) => (
                  <li key={href}>
                    <NavLink
                      to={href}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `flex min-h-9.5 items-center gap-3 rounded-md px-3 text-sm ${
                          isActive
                            ? 'bg-accent-soft font-semibold text-accent-text'
                            : 'text-ink hover:bg-sunken'
                        }`
                      }
                    >
                      <Icon className="size-4.5 shrink-0 opacity-75" aria-hidden="true" />
                      {name}
                    </NavLink>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
};
