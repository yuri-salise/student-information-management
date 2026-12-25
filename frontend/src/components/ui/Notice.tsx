import type { FC, ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface NoticeProps {
  tone?: 'ok' | 'warn' | 'bad' | 'neutral';
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const tones = {
  ok: ['bg-ok-soft', 'text-ok', CheckCircle2],
  warn: ['bg-warn-soft', 'text-warn', AlertCircle],
  bad: ['bg-bad-soft', 'text-bad', AlertCircle],
  neutral: ['bg-sunken', 'text-muted', Info],
} as const;

export const Notice: FC<NoticeProps> = ({
  tone = 'neutral',
  title,
  children,
  action,
  onDismiss,
  className = '',
}) => {
  const [bg, color, Icon] = tones[tone];
  return (
    <div
      role={tone === 'bad' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-md px-3.5 py-2.5 text-sm text-ink ${bg} ${className}`}
    >
      <Icon className={`mt-0.5 size-4 shrink-0 ${color}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div>{children}</div>}
      </div>
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-my-1 -mr-1.5 grid size-7 shrink-0 place-items-center rounded text-muted hover:text-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
