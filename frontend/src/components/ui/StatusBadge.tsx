import type { FC } from 'react';

type Tone = 'ok' | 'warn' | 'bad' | 'neutral';

export interface StatusBadgeProps {
  status?: string | null;
  className?: string;
  customLabel?: string;
}

const dots: Record<Tone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  bad: 'bg-bad',
  neutral: 'bg-line-strong',
};

/** Only states that need attention get coloured text; the rest read as plain words. */
const statuses: Record<string, [label: string, tone: Tone]> = {
  ACTIVE: ['Active', 'ok'],
  INACTIVE: ['Inactive', 'neutral'],
  GRADUATED: ['Graduated', 'neutral'],
  SUSPENDED: ['Suspended', 'bad'],
  ENROLLED: ['Enrolled', 'ok'],
  DROPPED: ['Dropped', 'neutral'],
  COMPLETED: ['Completed', 'neutral'],
  PASSED: ['Passed', 'ok'],
  FAILED: ['Failed', 'bad'],
  INCOMPLETE: ['Incomplete', 'warn'],
  INC: ['Incomplete', 'warn'],
  PENDING: ['Not graded', 'warn'],
};

export const StatusBadge: FC<StatusBadgeProps> = ({ status, className = '', customLabel }) => {
  if (!status) return <span className="text-muted">Not set</span>;

  const words = status.replace(/[_-]/g, ' ').toLowerCase();
  const [label, tone] = statuses[status.toUpperCase().trim()] ?? [
    words.charAt(0).toUpperCase() + words.slice(1),
    'neutral',
  ];
  const text = tone === 'bad' ? 'text-bad' : tone === 'warn' ? 'text-warn' : '';

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap ${text} ${className}`}>
      <span className={`size-2 shrink-0 rounded-full ${dots[tone]}`} aria-hidden="true" />
      {customLabel || label}
    </span>
  );
};
