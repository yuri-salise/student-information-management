import type { ReactNode } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Inbox } from 'lucide-react';
import { Pagination } from './Pagination';
import type { PaginatedMeta } from '../../types/api';

export interface ColumnDef<T> {
  id?: string;
  header: ReactNode | ((ctx: { column: ColumnDef<T> }) => ReactNode);
  accessorKey?: keyof T & string;
  accessor?: (row: T, index: number) => ReactNode;
  cell?: (row: T, index: number) => ReactNode;
  sortable?: boolean;
  sortKey?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  headerClassName?: string;
  width?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  keyExtractor?: (item: T, index: number) => string | number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (columnKey: string, order: 'asc' | 'desc') => void;
  isLoading?: boolean;
  loadingRowCount?: number;
  emptyMessage?: ReactNode;
  emptyDescription?: ReactNode;
  emptyIcon?: ReactNode;
  emptyAction?: ReactNode;
  pagination?: {
    meta: PaginatedMeta;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
    limitOptions?: number[];
  };
  toolbar?: ReactNode;
  onRowClick?: (item: T) => void;
  className?: string;
}

const alignClasses: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  sortBy,
  sortOrder,
  onSort,
  isLoading = false,
  loadingRowCount = 5,
  emptyMessage = 'No records found.',
  emptyDescription,
  emptyIcon,
  emptyAction,
  pagination,
  toolbar,
  onRowClick,
  className = '',
}: DataTableProps<T>) {
  const getKey = (item: T, index: number): string | number => {
    if (keyExtractor) return keyExtractor(item, index);
    if (typeof item === 'object' && item !== null && 'id' in item) {
      const withId = item as { id: string | number };
      return withId.id;
    }
    return index;
  };

  const getSortKey = (col: ColumnDef<T>): string | undefined => {
    return col.sortKey || col.id || col.accessorKey;
  };

  const handleHeaderClick = (col: ColumnDef<T>) => {
    if (!col.sortable || !onSort) return;
    const key = getSortKey(col);
    if (!key) return;

    if (sortBy === key) {
      onSort(key, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      onSort(key, 'asc');
    }
  };

  const renderCellValue = (col: ColumnDef<T>, row: T, rowIndex: number): ReactNode => {
    if (col.cell) {
      return col.cell(row, rowIndex);
    }
    if (col.accessor) {
      return col.accessor(row, rowIndex);
    }
    if (col.accessorKey) {
      const val = row[col.accessorKey];
      if (val === null || val === undefined) return '—';
      return String(val);
    }
    return null;
  };

  return (
    <div
      className={`w-full bg-maroon-dark/95 rounded-xl border border-garnet/40 shadow-lg overflow-hidden text-champagne ${className}`}
    >
      {/* Optional Toolbar Slot */}
      {toolbar && (
        <div className="p-4 border-b border-maroon/60 bg-canvas-surface/80">{toolbar}</div>
      )}

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          {/* Table Header */}
          <thead>
            <tr className="border-b border-maroon/60 bg-canvas-surface text-xs font-semibold uppercase tracking-wider text-champagne select-none">
              {columns.map((col, idx) => {
                const align = col.align || 'left';
                const sortKey = getSortKey(col);
                const isCurrentSort = !!sortKey && sortBy === sortKey;
                const headerContent =
                  typeof col.header === 'function' ? col.header({ column: col }) : col.header;

                const ariaSort = !col.sortable
                  ? undefined
                  : isCurrentSort
                  ? sortOrder === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none';

                return (
                  <th
                    key={col.id || col.accessorKey || idx}
                    scope="col"
                    aria-sort={ariaSort}
                    style={{ width: col.width }}
                    className={`px-4 py-3.5 ${alignClasses[align]} ${
                      col.headerClassName || ''
                    }`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleHeaderClick(col)}
                        className={`inline-flex items-center gap-1.5 hover:text-flame transition-colors cursor-pointer group focus:outline-none focus:text-flame ${
                          align === 'center'
                            ? 'mx-auto'
                            : align === 'right'
                            ? 'ml-auto'
                            : ''
                        }`}
                      >
                        <span className="font-semibold">{headerContent}</span>
                        <span className="shrink-0">
                          {isCurrentSort ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp
                                className="w-3.5 h-3.5 text-flame"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowDown
                                className="w-3.5 h-3.5 text-flame"
                                aria-hidden="true"
                              />
                            )
                          ) : (
                            <ArrowUpDown
                              className="w-3.5 h-3.5 text-champagne-dark opacity-60 group-hover:opacity-100 transition-opacity"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </button>
                    ) : (
                      <span>{headerContent}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-maroon/40 bg-canvas-surface/40 text-sm text-champagne">
            {isLoading ? (
              // Loading Skeleton Rows
              Array.from({ length: loadingRowCount }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`} className="animate-pulse">
                  {columns.map((col, colIdx) => (
                    <td
                      key={`skeleton-cell-${rowIdx}-${colIdx}`}
                      style={{ width: col.width }}
                      className={`px-4 py-3.5 ${alignClasses[col.align || 'left']}`}
                    >
                      <div
                        className={`h-4 bg-maroon/60 rounded-md ${
                          colIdx % 3 === 0 ? 'w-2/3' : colIdx % 2 === 0 ? 'w-1/2' : 'w-4/5'
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              // Empty State
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                    {emptyIcon ? (
                      <div className="mb-3">{emptyIcon}</div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-maroon/60 border border-garnet/40 flex items-center justify-center mb-3 text-champagne-muted">
                        <Inbox className="w-6 h-6" aria-hidden="true" />
                      </div>
                    )}
                    <h4 className="text-sm font-semibold text-champagne-light tracking-tight">
                      {emptyMessage}
                    </h4>
                    {emptyDescription && (
                      <p className="text-xs text-champagne-muted mt-1 leading-relaxed">
                        {emptyDescription}
                      </p>
                    )}
                    {emptyAction && <div className="mt-4">{emptyAction}</div>}
                  </div>
                </td>
              </tr>
            ) : (
              // Data Rows
              data.map((row, rowIdx) => {
                const rowKey = getKey(row, rowIdx);
                const isClickable = !!onRowClick;

                return (
                  <tr
                    key={rowKey}
                    onClick={() => isClickable && onRowClick(row)}
                    className={`transition-colors ${
                      isClickable
                        ? 'cursor-pointer hover:bg-garnet/30 active:bg-garnet/50'
                        : 'hover:bg-maroon/40'
                    }`}
                  >
                    {columns.map((col, colIdx) => {
                      const align = col.align || 'left';
                      return (
                        <td
                          key={col.id || col.accessorKey || colIdx}
                          style={{ width: col.width }}
                          className={`px-4 py-3.5 ${alignClasses[align]} ${
                            col.className || ''
                          }`}
                        >
                          {renderCellValue(col, row, rowIdx)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Integrated Pagination */}
      {pagination && (
        <Pagination
          meta={pagination.meta}
          onPageChange={pagination.onPageChange}
          onLimitChange={pagination.onLimitChange}
          limitOptions={pagination.limitOptions}
        />
      )}
    </div>
  );
}
