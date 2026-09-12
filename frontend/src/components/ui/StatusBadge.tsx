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
    badgeClass: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/60',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  INACTIVE: {
    label: 'Inactive',
    icon: MinusCircle,
    badgeClass: 'bg-stone-100 dark:bg-maroon-dark/80 text-stone-700 dark:text-champagne-muted border-stone-300 dark:border-champagne/20',
    iconClass: 'text-stone-500 dark:text-champagne-dark',
  },
  GRADUATED: {
    label: 'Graduated',
    icon: GraduationCap,
    badgeClass: 'bg-red-100 dark:bg-garnet text-red-900 dark:text-white border-red-300 dark:border-flame/50',
    iconClass: 'text-red-700 dark:text-white',
  },
  SUSPENDED: {
    label: 'Suspended',
    icon: Ban,
    badgeClass: 'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border-red-300 dark:border-red-800/60',
    iconClass: 'text-red-600 dark:text-red-400',
  },

  // Enrollment statuses
  ENROLLED: {
    label: 'Enrolled',
    icon: BookOpen,
    badgeClass: 'bg-orange-100 dark:bg-flame/20 text-orange-900 dark:text-flame-light border-orange-300 dark:border-flame/40',
    iconClass: 'text-orange-700 dark:text-flame',
  },
  DROPPED: {
    label: 'Dropped',
    icon: UserMinus,
    badgeClass: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/60',
    iconClass: 'text-amber-700 dark:text-amber-400',
  },
  COMPLETED: {
    label: 'Completed',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/60',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },

  // Academic Standing & Grade evaluation
  PASSED: {
    label: 'Passed',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/60',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  FAILED: {
    label: 'Failed',
    icon: XCircle,
    badgeClass: 'bg-rose-100 dark:bg-red-950/80 text-rose-900 dark:text-red-300 border-rose-300 dark:border-red-800/60',
    iconClass: 'text-rose-700 dark:text-red-400',
  },
  INCOMPLETE: {
    label: 'Incomplete',
    icon: Clock,
    badgeClass: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/60',
    iconClass: 'text-amber-700 dark:text-amber-400',
  },
  INC: {
    label: 'Incomplete',
    icon: Clock,
    badgeClass: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/60',
    iconClass: 'text-amber-700 dark:text-amber-400',
  },
  GOOD_STANDING: {
    label: 'Good Standing',
    icon: ShieldCheck,
    badgeClass: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/60',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  PROBATION: {
    label: 'Academic Probation',
    icon: AlertTriangle,
    badgeClass: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/60',
    iconClass: 'text-amber-700 dark:text-amber-400',
  },
  HONORS: {
    label: 'Honors',
    icon: Award,
    badgeClass: 'bg-amber-100 dark:bg-garnet text-amber-900 dark:text-white border-amber-300 dark:border-flame/50',
    iconClass: 'text-amber-700 dark:text-white',
  },

  // Term / Offerings
  UPCOMING: {
    label: 'Upcoming',
    icon: Calendar,
    badgeClass: 'bg-stone-100 dark:bg-maroon/60 text-stone-800 dark:text-champagne border-stone-300 dark:border-garnet/60',
    iconClass: 'text-stone-600 dark:text-champagne-muted',
  },
  ONGOING: {
    label: 'Ongoing',
    icon: PlayCircle,
    badgeClass: 'bg-orange-100 dark:bg-flame/20 text-orange-900 dark:text-flame-light border-orange-300 dark:border-flame/40',
    iconClass: 'text-orange-700 dark:text-flame',
  },
  PENDING: {
    label: 'Pending',
    icon: Clock,
    badgeClass: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/60',
    iconClass: 'text-amber-700 dark:text-amber-400',
  },
  ARCHIVED: {
    label: 'Archived',
    icon: Archive,
    badgeClass: 'bg-stone-100 dark:bg-maroon-dark/80 text-stone-700 dark:text-champagne-muted border-stone-300 dark:border-champagne/20',
    iconClass: 'text-stone-500 dark:text-champagne-dark',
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
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-maroon-dark text-champagne-muted border border-maroon ${className}`}
      >
        <span>N/A</span>
      </span>
    );
  }

  const normalized = status.toUpperCase().trim();
  const config = statusMap[normalized] || {
    label: formatFallbackLabel(status),
    icon: Tag,
    badgeClass: 'bg-maroon-dark text-champagne border-maroon',
    iconClass: 'text-champagne-muted',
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
