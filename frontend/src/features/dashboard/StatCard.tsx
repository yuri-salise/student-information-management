import type { FC, ReactNode, KeyboardEvent } from 'react';
import type { LucideIcon } from 'lucide-react';

export type StatCardVariant = 'indigo' | 'emerald' | 'amber' | 'sky' | 'purple' | 'rose' | 'default';

export interface StatCardProps {
  title: string;
  value?: string | number | null;
  icon: LucideIcon;
  footnote?: string;
  isLoading?: boolean;
  variant?: StatCardVariant;
  onClick?: () => void;
  badge?: ReactNode;
  className?: string;
}

const variantStyles: Record<StatCardVariant, { iconBg: string; iconColor: string; accentBorder: string }> = {
  indigo: {
    iconBg: 'bg-rose-100 dark:bg-garnet/40 border border-rose-300 dark:border-flame/30',
    iconColor: 'text-rose-800 dark:text-flame',
    accentBorder: 'hover:border-flame/60 hover:shadow-maroon/50',
  },
  emerald: {
    iconBg: 'bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700/50',
    iconColor: 'text-emerald-800 dark:text-emerald-400',
    accentBorder: 'hover:border-emerald-500/60 hover:shadow-emerald-950/40',
  },
  amber: {
    iconBg: 'bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700/50',
    iconColor: 'text-amber-800 dark:text-amber-400',
    accentBorder: 'hover:border-amber-500/60 hover:shadow-amber-950/40',
  },
  sky: {
    iconBg: 'bg-orange-100 dark:bg-flame/20 border border-orange-300 dark:border-flame/40',
    iconColor: 'text-orange-800 dark:text-flame-light',
    accentBorder: 'hover:border-flame/60 hover:shadow-maroon/50',
  },
  purple: {
    iconBg: 'bg-red-100 dark:bg-garnet/60 border border-red-300 dark:border-flame/40',
    iconColor: 'text-red-900 dark:text-white',
    accentBorder: 'hover:border-flame/60 hover:shadow-maroon/50',
  },
  rose: {
    iconBg: 'bg-red-100 dark:bg-red-950/70 border border-red-300 dark:border-red-700/50',
    iconColor: 'text-red-800 dark:text-red-400',
    accentBorder: 'hover:border-red-500/60 hover:shadow-red-950/40',
  },
  default: {
    iconBg: 'bg-maroon-dark/60 dark:bg-maroon/60 border border-garnet/30 dark:border-garnet/50',
    iconColor: 'text-champagne',
    accentBorder: 'hover:border-flame/50 hover:shadow-maroon/50',
  },
};

export const StatCard: FC<StatCardProps> = ({
  title,
  value,
  icon: IconComponent,
  footnote,
  isLoading = false,
  variant = 'default',
  onClick,
  badge,
  className = '',
}) => {
  const config = variantStyles[variant];

  if (isLoading) {
    return (
      <div
        className={`bg-maroon-dark rounded-xl border border-garnet/40 p-5 shadow-sm transition ${className}`}
        aria-busy="true"
        aria-label={`Loading ${title}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-24 bg-maroon/70 rounded animate-pulse" />
            <div className="h-8 w-20 bg-maroon/70 rounded animate-pulse" />
          </div>
          <div className="w-12 h-12 rounded-xl bg-maroon/60 animate-pulse shrink-0" />
        </div>
        {footnote && (
          <div className="mt-4 pt-3 border-t border-maroon/50">
            <div className="h-3 w-36 bg-maroon/50 rounded animate-pulse" />
          </div>
        )}
      </div>
    );
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      className={`group bg-gradient-to-br from-maroon via-maroon to-maroon-dark rounded-xl border border-garnet/40 p-5 shadow-lg card-hover text-champagne ${
        onClick
          ? `cursor-pointer hover:shadow-xl ${config.accentBorder} focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-flame active:scale-[0.99]`
          : ''
      } ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? handleKeyDown : undefined}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-champagne-muted truncate group-hover:text-champagne transition-colors">
            {title}
          </p>
          <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
            <span className="text-2xl sm:text-3xl font-bold text-champagne-light tracking-tight tabular-nums">
              {value !== undefined && value !== null ? value : '—'}
            </span>
            {badge && <span className="shrink-0">{badge}</span>}
          </div>
        </div>

        <div
          className={`p-3 rounded-xl shrink-0 ${config.iconBg} ${config.iconColor} group-hover:scale-105 group-hover:shadow-md transition-all duration-200`}
          aria-hidden="true"
        >
          <IconComponent className="w-6 h-6" />
        </div>
      </div>

      {footnote && (
        <div className="mt-4 pt-3 border-t border-maroon/50 flex items-center justify-between text-xs text-champagne-muted">
          <span className="truncate">{footnote}</span>
        </div>
      )}
    </div>
  );
};
