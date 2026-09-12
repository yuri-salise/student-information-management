import type { FC, ChangeEvent } from 'react';
import type { PaginatedMeta } from '../../types/api';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

export interface PaginationProps {
  meta: PaginatedMeta;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  limitOptions?: number[];
  showLimitSelector?: boolean;
  className?: string;
}

function getPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [1, 'ellipsis', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
}

export const Pagination: FC<PaginationProps> = ({
  meta,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 25, 50, 100],
  showLimitSelector = true,
  className = '',
}) => {
  const { page, limit, totalPages, total, hasNextPage, hasPrevPage } = meta;

  const startRecord = total === 0 ? 0 : (page - 1) * limit + 1;
  const endRecord = Math.min(page * limit, total);

  const canGoPrev = hasPrevPage && page > 1;
  const canGoNext = hasNextPage && page < totalPages;

  const handleLimitChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const newLimit = Number(e.target.value);
    if (onLimitChange && !Number.isNaN(newLimit)) {
      onLimitChange(newLimit);
    }
  };

  const pages = getPageNumbers(page, totalPages);

  return (
    <nav
      role="navigation"
      aria-label="Pagination Navigation"
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 bg-canvas-surface/90 border-t border-maroon/60 text-xs text-champagne ${className}`}
    >
      {/* Left side: Results Count & Limit Selector */}
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-champagne-muted">
          Showing <span className="font-semibold text-champagne-light">{startRecord}</span> to{' '}
          <span className="font-semibold text-champagne-light">{endRecord}</span> of{' '}
          <span className="font-semibold text-champagne-light">{total}</span> entries
        </p>

        {showLimitSelector && onLimitChange && (
          <div className="flex items-center gap-2 text-champagne-muted">
            <label htmlFor="pagination-limit-select" className="sr-only">
              Rows per page
            </label>
            <span>Rows:</span>
            <select
              id="pagination-limit-select"
              value={limit}
              onChange={handleLimitChange}
              className="px-2 py-1 bg-maroon-dark border border-garnet/50 rounded-md text-xs font-medium text-champagne-light focus:outline-none focus:ring-2 focus:ring-flame/30 focus:border-flame cursor-pointer"
            >
              {limitOptions.map((opt) => (
                <option key={opt} value={opt} className="bg-canvas-surface text-champagne-light">
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right side: Page navigation */}
      <div className="flex items-center gap-1">
        {/* First page button */}
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={!canGoPrev}
          aria-label="Go to first page"
          className="p-1.5 rounded-md text-champagne-muted hover:text-champagne-light hover:bg-maroon disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronsLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Previous page button */}
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!canGoPrev}
          aria-label="Go to previous page"
          className="p-1.5 rounded-md text-champagne-muted hover:text-champagne-light hover:bg-maroon disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Numbered page buttons */}
        <div className="flex items-center gap-1">
          {pages.map((item, idx) => {
            if (item === 'ellipsis') {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 py-1 text-champagne-dark select-none"
                  aria-hidden="true"
                >
                  …
                </span>
              );
            }

            const isCurrent = item === page;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Page ${item}`}
                className={`min-w-8 h-8 px-2.5 rounded-md text-xs font-medium transition-all cursor-pointer flex items-center justify-center ${
                  isCurrent
                    ? 'bg-garnet text-champagne-light font-bold shadow-xs border border-flame/50'
                    : 'text-champagne-muted hover:bg-maroon/60 hover:text-champagne-light'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* Next page button */}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!canGoNext}
          aria-label="Go to next page"
          className="p-1.5 rounded-md text-champagne-muted hover:text-champagne-light hover:bg-maroon disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Last page button */}
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={!canGoNext}
          aria-label="Go to last page"
          className="p-1.5 rounded-md text-champagne-muted hover:text-champagne-light hover:bg-maroon disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronsRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
};
