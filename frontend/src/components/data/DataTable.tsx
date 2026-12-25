import type { ReactNode } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { Pagination, type PaginationProps } from './Pagination';
import { Button } from '../ui/Button';

export interface ColumnDef<T> {
  /** Use the id `actions` for the column that holds row buttons. */
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Set to make the column sortable by this API field. */
  sortKey?: string;
  align?: 'left' | 'right';
  className?: string;
}

export interface DataTableProps<T> {
  caption: string;
  data: T[];
  /** The first column names the record; on a phone it becomes the heading of the row. */
  columns: ColumnDef<T>[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (sortKey: string, order: 'asc' | 'desc') => void;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  emptyMessage: string;
  emptyDescription?: ReactNode;
  emptyAction?: ReactNode;
  pagination?: PaginationProps;
  toolbar?: ReactNode;
}

const Message = ({
  title,
  description,
  action,
  isError = false,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  isError?: boolean;
}) => (
  <div role={isError ? 'alert' : undefined} className="border-t border-line px-4 py-12 text-center">
    <p className={`font-medium ${isError ? 'text-bad' : ''}`}>{title}</p>
    {description && <p className="mx-auto mt-1 max-w-sm text-muted">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export function DataTable<T extends { id: string }>({
  caption,
  data,
  columns,
  sortBy,
  sortOrder,
  onSort,
  isLoading = false,
  error,
  onRetry,
  emptyMessage,
  emptyDescription,
  emptyAction,
  pagination,
  toolbar,
}: DataTableProps<T>) {
  const failed = !!error && !isLoading;
  const rows = failed ? [] : data;

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-surface">
      {toolbar && <div className="border-b border-line p-3">{toolbar}</div>}

      <div className="overflow-x-auto" aria-busy={isLoading}>
        <table className="data-table stack w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-sunken text-muted">
              {columns.map((col) => {
                const active = !!col.sortKey && sortBy === col.sortKey;
                const Icon = !active ? ArrowUpDown : sortOrder === 'asc' ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={
                      active ? (sortOrder === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                    className={`font-medium whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''} ${col.className ?? ''}`}
                  >
                    {col.id === 'actions' ? (
                      <span className="sr-only">{col.header}</span>
                    ) : col.sortKey && onSort ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSort(col.sortKey!, active && sortOrder === 'asc' ? 'desc' : 'asc')
                        }
                        className={`inline-flex items-center gap-1.5 rounded-sm hover:text-ink ${active ? 'text-ink' : ''}`}
                      >
                        {col.header}
                        <Icon
                          className={`size-3.5 ${active ? '' : 'opacity-50'}`}
                          aria-hidden="true"
                        />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 8 }, (_, i) => (
                  <tr key={i} aria-hidden="true">
                    {columns.map((col) => (
                      <td key={col.id}>
                        <span className="block h-5 w-3/4 rounded bg-sunken" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={row.id} className="hover:bg-sunken/70">
                    {columns.map((col, i) => (
                      <td
                        key={col.id}
                        data-label={i > 0 && col.id !== 'actions' ? col.header : undefined}
                        className={`${i === 0 ? 'cell-title' : ''} ${col.id === 'actions' ? 'cell-actions' : ''} ${col.align === 'right' ? 'text-right tabular-nums' : ''} ${col.className ?? ''}`}
                      >
                        {/* One child, because a phone lays the cell out as label and value */}
                        <div>{col.cell(row)}</div>
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {failed ? (
        <Message
          isError
          title="This list could not be loaded"
          description={error instanceof Error ? error.message : 'The server did not answer.'}
          action={
            onRetry && (
              <Button variant="outline" onClick={onRetry}>
                Try again
              </Button>
            )
          }
        />
      ) : (
        !isLoading &&
        rows.length === 0 && (
          <Message title={emptyMessage} description={emptyDescription} action={emptyAction} />
        )
      )}

      {pagination && !failed && <Pagination {...pagination} />}
    </section>
  );
}
