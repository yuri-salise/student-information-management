import type { FC } from 'react';

/** The school seal: an open record book on the school red. */
export const Seal: FC<{ className?: string }> = ({ className = 'size-8' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path d="M4 3h24v15c0 6-5 9.500-12 12C9 27.500 4 24 4 18z" fill="#8c1c24" />
    <path
      d="M16 11.500c-2-1.600-4.600-2.100-7.500-2v9.500c2.900-.1 5.500.4 7.500 2 2-1.600 4.600-2.100 7.500-2V9.500c-2.900-.1-5.500.4-7.500 2zm0 0V21"
      fill="none"
      stroke="#fff"
      strokeWidth="1.700"
      strokeLinejoin="round"
    />
  </svg>
);

export const Wordmark: FC = () => (
  <span className="flex items-center gap-2.5">
    <Seal />
    <span className="leading-tight">
      <span className="block font-semibold">SIMS</span>
      <span className="block text-xs text-muted">Student records</span>
    </span>
  </span>
);
