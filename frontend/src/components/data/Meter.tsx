import type { FC } from 'react';

/** "13 of 24" with a thin bar, for grading progress and seats taken. */
export const Meter: FC<{ value: number; max: number; label: string; note?: string }> = ({
  value,
  max,
  label,
  note,
}) => (
  <span className="inline-block w-36 text-left tabular-nums">
    <span className="flex justify-between gap-2">
      <span>
        {value} of {max}
      </span>
      {note && <span className="text-muted">{note}</span>}
    </span>
    <span
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="mt-1 block h-1 overflow-hidden rounded-full bg-line"
    >
      <span
        className="block h-full rounded-full bg-muted"
        style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` }}
      />
    </span>
  </span>
);
