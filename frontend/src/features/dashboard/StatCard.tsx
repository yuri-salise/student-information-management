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
    iconBg: 'bg-indigo-50 text-indigo-600',
    iconColor: 'text-indigo-600',
    accentBorder: 'hover:border-indigo-300 hover:shadow-indigo-500/5',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600',
    iconColor: 'text-emerald-600',
    accentBorder: 'hover:border-emerald-300 hover:shadow-emerald-500/5',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600',
    iconColor: 'text-amber-600',
    accentBorder: 'hover:border-amber-300 hover:shadow-amber-500/5',
  },
  sky: {
    iconBg: 'bg-sky-50 text-sky-600',
    iconColor: 'text-sky-600',
    accentBorder: 'hover:border-sky-300 hover:shadow-sky-500/5',
  },
  purple: {
    iconBg: 'bg-purple-50 text-purple-600',
    iconColor: 'text-purple-600',
    accentBorder: 'hover:border-purple-300 hover:shadow-purple-500/5',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-600',
    iconColor: 'text-rose-600',
    accentBorder: 'hover:border-rose-300 hover:shadow-rose-500/5',
  },
  default: {
    iconBg: 'bg-slate-100 text-slate-700',
    iconColor: 'text-slate-600',
    accentBorder: 'hover:border-slate-300 hover:shadow-slate-500/5',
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
        className={`bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs transition ${className}`}
        aria-busy="true"
        aria-label={`Loading ${title}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-24 bg-slate-200 rounded animate-pulse" />
            <div className="h-8 w-20 bg-slate-200 rounded animate-pulse" />
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 animate-pulse shrink-0" />
        </div>
        {footnote && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="h-3 w-36 bg-slate-100 rounded animate-pulse" />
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
      className={`bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs transition-all duration-200 ${
        onClick
          ? `cursor-pointer hover:shadow-md ${config.accentBorder} focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-500`
          : ''
      } ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? handleKeyDown : undefined}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {value !== undefined && value !== null ? value : '—'}
            </span>
            {badge && <span className="shrink-0">{badge}</span>}
          </div>
        </div>

        <div className={`p-3 rounded-xl shrink-0 ${config.iconBg}`} aria-hidden="true">
          <IconComponent className="w-6 h-6" />
        </div>
      </div>

      {footnote && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="truncate">{footnote}</span>
        </div>
      )}
    </div>
  );
};
