import { useState, useMemo, type FC } from 'react';
import {
  Calendar,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  Layers,
  Sparkles,
  Search,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useTerms, useDeleteTerm } from './useTerms';
import { TermFormModal } from './TermFormModal';
import type { AcademicTerm } from '../../types';

const formatDateRange = (start?: string | null, end?: string | null): string => {
  if (!start || !end) return 'Dates TBA';
  try {
    const s = new Date(start);
    const e = new Date(end);
    const sStr = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(s);
    const eStr = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(e);
    return `${sStr} – ${eStr}`;
  } catch {
    return `${start} – ${end}`;
  }
};

export const TermsPage: FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';
  const canDelete = user?.role === 'ADMIN';

  // 1. Search State
  const [searchInput, setSearchInput] = useState('');

  // 2. Modals State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState<AcademicTerm | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [termToDelete, setTermToDelete] = useState<AcademicTerm | null>(null);

  // 3. Notification Banners
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    data: terms = [],
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = useTerms();

  const deleteTermMutation = useDeleteTerm();

  // Filtered terms by search query
  const filteredTerms = useMemo(() => {
    if (!searchInput.trim()) return terms;
    const q = searchInput.trim().toLowerCase();
    return terms.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        (t.academicYear && t.academicYear.toLowerCase().includes(q)) ||
        (t.semester && t.semester.toLowerCase().includes(q)),
    );
  }, [terms, searchInput]);

  // Find currently active term
  const activeTerm = useMemo(() => terms.find((t) => t.isCurrent), [terms]);

  const handleCreateTerm = () => {
    setEditingTerm(null);
    setIsFormOpen(true);
  };

  const handleEditTerm = (term: AcademicTerm) => {
    setEditingTerm(term);
    setIsFormOpen(true);
  };

  const handlePromptDelete = (term: AcademicTerm) => {
    setTermToDelete(term);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!termToDelete) return;
    try {
      const res = await deleteTermMutation.mutateAsync(termToDelete.id);
      setIsDeleteOpen(false);
      setTermToDelete(null);
      setSuccessMessage(res.message || `Academic term "${termToDelete.code}" deleted successfully.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to delete academic term record.');
      }
    }
  };

  const handleFormSuccess = (saved: AcademicTerm) => {
    setSuccessMessage(
      editingTerm
        ? `Academic term "${saved.code}" updated successfully.`
        : `Academic term "${saved.code}" created successfully.`,
    );
  };

  const columns: ColumnDef<AcademicTerm>[] = useMemo(
    () => [
      {
        id: 'status',
        header: 'Status',
        width: '140px',
        align: 'center',
        cell: (t) =>
          t.isCurrent ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
              Active Term
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-maroon-dark/60 text-champagne-muted border border-garnet/40">
              Inactive
            </span>
          ),
      },
      {
        id: 'code',
        header: 'Term Code',
        accessorKey: 'code',
        width: '150px',
        cell: (t) => (
          <span className="font-mono font-bold text-champagne bg-canvas-surface px-2.5 py-1 rounded-md border border-garnet/40">
            {t.code}
          </span>
        ),
      },
      {
        id: 'name',
        header: 'Term Title',
        accessorKey: 'name',
        cell: (t) => (
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-champagne">{t.name}</span>
            <span className="text-xs text-champagne-muted">
              A.Y. {t.academicYear || '—'} &bull; {t.semester ? `${t.semester} Semester` : 'Regular Term'}
            </span>
          </div>
        ),
      },
      {
        id: 'dates',
        header: 'Calendar Scheduling Window',
        cell: (t) => (
          <div className="flex items-center gap-1.5 text-xs text-champagne font-medium">
            <CalendarDays className="w-3.5 h-3.5 text-flame shrink-0" />
            <span>{formatDateRange(t.startDate, t.endDate)}</span>
          </div>
        ),
      },
      {
        id: 'offerings',
        header: 'Offerings',
        align: 'center',
        width: '130px',
        cell: (t) => (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-canvas-surface text-champagne border border-garnet/40">
            <Layers className="w-3.5 h-3.5 text-flame" />
            <span>{t._count?.offerings ?? 0}</span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        align: 'right',
        width: '160px',
        cell: (t) => {
          if (!canManage && !canDelete) return null;

          return (
            <div
              className="flex items-center justify-end gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              {canManage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEditTerm(t)}
                  title="Edit term"
                  className="px-2.5 py-1 text-xs font-medium text-flame hover:text-champagne hover:border-flame"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1" />
                  <span>Edit</span>
                </Button>
              )}

              {canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePromptDelete(t)}
                  title="Delete term"
                  className="px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 hover:text-rose-800 dark:hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                  <span>Delete</span>
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [canManage, canDelete],
  );

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-garnet to-maroon border border-flame/30 flex items-center justify-center text-white shadow-md shadow-black/20">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-champagne-light">
                Academic Terms
              </h1>
              <p className="text-xs text-champagne-muted mt-0.5">
                Academic years, semesters, enrollment windows, and active term designation.
              </p>
            </div>
          </div>
        </div>

        {canManage && (
          <div className="shrink-0">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleCreateTerm}
            >
              Create Academic Term
            </Button>
          </div>
        )}
      </div>

      {/* 2. Success Banner */}
      {successMessage && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-600/40 text-emerald-900 dark:text-emerald-200 flex items-start justify-between gap-3 shadow-md shadow-black/20"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-emerald-800 dark:text-emerald-300">Operation Successful</span>
              <span>{successMessage}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 p-1"
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. Error Banner */}
      {(errorMessage || isError) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-600/40 text-rose-900 dark:text-rose-200 flex items-start justify-between gap-3 shadow-md shadow-black/20"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-rose-800 dark:text-rose-300">Action Failed</span>
              <span>
                {errorMessage ||
                  (fetchError instanceof Error ? fetchError.message : 'Failed to load academic terms.')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-200 p-1"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4. Active Term Highlight Banner */}
      {activeTerm && (
        <div className="relative overflow-hidden bg-gradient-to-r from-maroon-dark via-maroon to-maroon-dark rounded-2xl p-6 text-champagne shadow-md border border-garnet/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                  Currently Active Term
                </span>
                <span className="text-xs text-champagne-muted font-mono">
                  {activeTerm.code}
                </span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-champagne-light flex items-center gap-2">
                <span>{activeTerm.name}</span>
                <Sparkles className="w-4 h-4 text-flame" />
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-champagne-muted">
                <div className="flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-flame" />
                  <span>{formatDateRange(activeTerm.startDate, activeTerm.endDate)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-flame" />
                  <span>{activeTerm._count?.offerings ?? 0} Active Offerings</span>
                </div>
              </div>
            </div>

            {canManage && (
              <div className="shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleEditTerm(activeTerm)}
                  className="bg-garnet hover:bg-garnet/80 text-white border border-flame/30 font-semibold shadow-xs"
                >
                  Edit Active Term
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Search Bar */}
      <div className="bg-maroon-dark/70 rounded-xl border border-garnet/30 p-4 shadow-md shadow-black/20 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search terms by code, name, year, or semester..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-garnet/50 text-sm focus:outline-none focus:border-flame focus:ring-2 focus:ring-flame/20 bg-canvas-surface text-champagne placeholder-champagne-muted/60"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-champagne-muted hover:text-champagne"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchInput && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSearchInput('')}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              className="text-xs text-champagne-muted hover:text-champagne"
            >
              Reset Search
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-champagne-muted pt-2 border-t border-garnet/20">
          <span>
            Total terms: <strong className="text-champagne font-bold">{terms.length}</strong>
          </span>
          {searchInput && (
            <span className="italic">
              Filtering by: &ldquo;{searchInput}&rdquo; ({filteredTerms.length} matching)
            </span>
          )}
        </div>
      </div>

      {/* 6. Terms DataTable */}
      <DataTable<AcademicTerm>
        data={filteredTerms}
        columns={columns}
        isLoading={isLoading}
        loadingRowCount={3}
        keyExtractor={(t) => t.id}
        emptyMessage="No academic terms found"
        emptyDescription={
          searchInput
            ? 'No terms match your search keywords. Try adjusting your search query.'
            : 'No academic terms have been defined in the system yet. Click below to add the first term.'
        }
        emptyAction={
          searchInput ? (
            <Button variant="outline" size="sm" onClick={() => setSearchInput('')}>
              Clear Search
            </Button>
          ) : canManage ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleCreateTerm}
            >
              Create Academic Term
            </Button>
          ) : undefined
        }
      />

      {/* 6. Term Form Modal */}
      <TermFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTerm(null);
        }}
        term={editingTerm}
        onSuccess={handleFormSuccess}
      />

      {/* 7. Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setTermToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Academic Term"
        type="destructive"
        confirmText="Delete Term"
        isLoading={deleteTermMutation.isPending}
        message={
          <div>
            <p>
              Are you sure you want to delete academic term{' '}
              <strong className="text-champagne font-bold">
                {termToDelete?.code}
              </strong>{' '}
              ({termToDelete?.name})?
            </p>
            <p className="mt-2 text-xs text-champagne-muted leading-relaxed">
              Institutional referential integrity policy prevents deleting academic terms that have
              associated course offerings or student enrollment records.
            </p>
          </div>
        }
      />
    </div>
  );
};
