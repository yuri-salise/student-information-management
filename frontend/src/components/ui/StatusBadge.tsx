import type { FC } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  CheckCircle2,
  MinusCircle,
  GraduationCap,
  Ban,
  BookOpen,
  UserMinus,
  XCircle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Award,
  Calendar,
  PlayCircle,
  Archive,
  Tag,
} from 'lucide-react';

export type StatusBadgeSize = 'sm' | 'md';

export type StatusType =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'GRADUATED'
  | 'SUSPENDED'
  | 'ENROLLED'
  | 'DROPPED'
  | 'COMPLETED'
  | 'PASSED'
  | 'FAILED'
  | 'INCOMPLETE'
  | 'GOOD_STANDING'
  | 'PROBATION'
  | 'HONORS'
  | 'UPCOMING'
  | 'ONGOING'
  | 'PENDING'
  | 'ARCHIVED'
  | (string & {});

export interface StatusBadgeProps {
  status?: StatusType | null;
  size?: StatusBadgeSize;
  className?: string;
  showIcon?: boolean;
  customLabel?: string;
}

interface StatusConfig {
  label: string;
  icon: LucideIcon;
  badgeClass: string;
  iconClass: string;
}

const statusMap: Record<string, StatusConfig> = {
  // Student statuses
  ACTIVE: {
    label: 'Active',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    iconClass: 'text-emerald-600',
  },
  INACTIVE: {
    label: 'Inactive',
    icon: MinusCircle,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    iconClass: 'text-slate-500',
  },
  GRADUATED: {
    label: 'Graduated',
    icon: GraduationCap,
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200/80',
    iconClass: 'text-purple-600',
  },
  SUSPENDED: {
    label: 'Suspended',
    icon: Ban,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200/80',
    iconClass: 'text-rose-600',
  },

  // Enrollment statuses
  ENROLLED: {
    label: 'Enrolled',
    icon: BookOpen,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200/80',
    iconClass: 'text-sky-600',
  },
  DROPPED: {
    label: 'Dropped',
    icon: UserMinus,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    iconClass: 'text-amber-600',
  },
  COMPLETED: {
    label: 'Completed',
    icon: CheckCircle2,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200/80',
    iconClass: 'text-teal-600',
  },

  // Academic Standing & Grade evaluation
  PASSED: {
    label: 'Passed',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    iconClass: 'text-emerald-600',
  },
  FAILED: {
    label: 'Failed',
    icon: XCircle,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200/80',
    iconClass: 'text-rose-600',
  },
  INCOMPLETE: {
    label: 'Incomplete',
    icon: Clock,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    iconClass: 'text-amber-600',
  },
  INC: {
    label: 'Incomplete',
    icon: Clock,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    iconClass: 'text-amber-600',
  },
  GOOD_STANDING: {
    label: 'Good Standing',
    icon: ShieldCheck,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    iconClass: 'text-emerald-600',
  },
  PROBATION: {
    label: 'Academic Probation',
    icon: AlertTriangle,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    iconClass: 'text-amber-600',
  },
  HONORS: {
    label: 'Honors',
    icon: Award,
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200/80',
    iconClass: 'text-violet-600',
  },

  // Term / Offerings
  UPCOMING: {
    label: 'Upcoming',
    icon: Calendar,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    iconClass: 'text-slate-500',
  },
  ONGOING: {
    label: 'Ongoing',
    icon: PlayCircle,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    iconClass: 'text-indigo-600',
  },
  PENDING: {
    label: 'Pending',
    icon: Clock,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    iconClass: 'text-amber-600',
  },
  ARCHIVED: {
    label: 'Archived',
    icon: Archive,
    badgeClass: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    iconClass: 'text-zinc-500',
  },
};

const formatFallbackLabel = (raw: string): string => {
  return raw
    .replace(/[_-]/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const StatusBadge: FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  className = '',
  showIcon = true,
  customLabel,
}) => {
  if (!status) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200 ${className}`}
      >
        <span>N/A</span>
      </span>
    );
  }

  const normalized = status.toUpperCase().trim();
  const config = statusMap[normalized] || {
    label: formatFallbackLabel(status),
    icon: Tag,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    iconClass: 'text-slate-500',
  };

  const IconComponent = config.icon;
  const labelText = customLabel || config.label;

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-[11px] gap-1 rounded-md'
      : 'px-2.5 py-1 text-xs gap-1.5 rounded-full';

  const iconSizeClass = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <span
      className={`inline-flex items-center font-medium border select-none ${sizeClasses} ${config.badgeClass} ${className}`}
    >
      {showIcon && (
        <IconComponent
          className={`${iconSizeClass} shrink-0 ${config.iconClass}`}
          aria-hidden="true"
        />
      )}
      <span>{labelText}</span>
    </span>
  );
};
