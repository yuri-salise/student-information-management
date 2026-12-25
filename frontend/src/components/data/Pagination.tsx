import type { FC } from 'react';
import type { PaginatedMeta } from '../../types/api';
import { Button } from '../ui/Button';

export interface PaginationProps {
  meta: PaginatedMeta;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  limitOptions?: number[];
}

export const Pagination: FC<PaginationProps> = ({
  meta,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 25, 50, 100],
}) => {
  const { page, limit, totalPages, total } = meta;
  if (total === 0) return null;

  return (
    <nav
      aria-label="Pages"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line px-4 py-2.5 text-muted tabular-nums"
    >
      <p>
        {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total.toLocaleString('en')}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {onLimitChange && (
          <label className="hidden items-center gap-2 sm:flex">
            Rows
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="field min-h-8! w-auto! px-2! py-0.5!"
            >
              {limitOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </nav>
  );
};
