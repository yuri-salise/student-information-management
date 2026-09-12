import { useState, useEffect, useMemo, type FC } from 'react';
import {
  BookMarked,
  Plus,
  Search,
  X,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Users,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { usePrograms, useDeleteProgram } from './usePrograms';
import { ProgramFormModal } from './ProgramFormModal';
import type { Program } from '../../types';

export const ProgramsPage: FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';
  const canDelete = user?.role === 'ADMIN';

  // 1. Search State
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // 2. Modals State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [programToDelete, setProgramToDelete] = useState<Program | null>(null);

  // 3. Notification Banners
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 300ms Debounce on Search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
    }),
    [debouncedSearch],
  );

  const {
    data: programs = [],
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = usePrograms(queryParams);

  const deleteProgramMutation = useDeleteProgram();

  const handleCreateProgram = () => {
    setEditingProgram(null);
    setIsFormOpen(true);
  };

  const handleEditProgram = (program: Program) => {
    setEditingProgram(program);
    setIsFormOpen(true);
  };

  const handlePromptDelete = (program: Program) => {
    setProgramToDelete(program);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!programToDelete) return;
    try {
      const res = await deleteProgramMutation.mutateAsync(programToDelete.id);
      setIsDeleteOpen(false);
      setProgramToDelete(null);
      setSuccessMessage(res.message || `Program "${programToDelete.code}" deleted successfully.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to delete program record.');
      }
    }
  };

  const handleFormSuccess = (saved: Program) => {
    setSuccessMessage(
      editingProgram
        ? `Program "${saved.code}" updated successfully.`
        : `Program "${saved.code}" registered successfully.`,
    );
  };

  const columns: ColumnDef<Program>[] = useMemo(
    () => [
      {
        id: 'code',
        header: 'Program Code',
        accessorKey: 'code',
        sortable: false,
        width: '140px',
        cell: (prog) => (
          <span className="font-mono font-bold text-slate-900 bg-slate-100/90 px-2.5 py-1 rounded-md border border-slate-200">
            {prog.code}
          </span>
        ),
      },
      {
        id: 'name',
        header: 'Program Name & Curriculum',
        sortable: false,
        cell: (prog) => (
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-slate-900">{prog.name}</span>
            {prog.description && (
              <span className="text-xs text-slate-500 mt-0.5 line-clamp-1 max-w-lg">
                {prog.description}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'department',
        header: 'Academic Department',
        sortable: false,
        width: '240px',
        cell: (prog) => (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {prog.department || 'Unassigned'}
          </span>
        ),
      },
      {
        id: 'studentsCount',
        header: 'Enrolled Students',
        sortable: false,
        align: 'center',
        width: '160px',
        cell: (prog) => (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
            <Users className="w-3.5 h-3.5 text-indigo-500" />
            <span>{prog._count?.students ?? 0} Students</span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        align: 'right',
        width: '160px',
        cell: (prog) => {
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
                  onClick={() => handleEditProgram(prog)}
                  title="Edit program"
                  className="px-2.5 py-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:border-indigo-300"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1" />
                  <span>Edit</span>
                </Button>
              )}

              {canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePromptDelete(prog)}
                  title="Delete program"
                  className="px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700"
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
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shadow-xs">
              <BookMarked className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Academic Programs
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Degree curricula, academic departments, and student enrollment counts.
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
              onClick={handleCreateProgram}
            >
              Add Program
            </Button>
          </div>
        )}
      </div>

      {/* 2. Success Banner */}
      {successMessage && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block">Operation Successful</span>
              <span>{successMessage}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-500 hover:text-emerald-700 p-1"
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
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block">Action Failed</span>
              <span>
                {errorMessage ||
                  (fetchError instanceof Error ? fetchError.message : 'Failed to load degree programs.')}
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
              className="text-rose-500 hover:text-rose-700 p-1"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4. Search Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search programs by code, name, or department..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 bg-white placeholder-slate-400"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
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
              className="text-xs text-slate-600 hover:text-slate-900"
            >
              Reset Search
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>
            Total programs: <strong className="text-slate-800">{programs.length}</strong>
          </span>
          {debouncedSearch && (
            <span className="italic">
              Filtering by: &ldquo;{debouncedSearch}&rdquo;
            </span>
          )}
        </div>
      </div>

      {/* 5. Programs DataTable */}
      <DataTable<Program>
        data={programs}
        columns={columns}
        isLoading={isLoading}
        loadingRowCount={3}
        keyExtractor={(p) => p.id}
        emptyMessage="No degree programs found"
        emptyDescription={
          searchInput
            ? 'No programs match your search query. Try adjusting your search keywords.'
            : 'No degree programs have been registered in the system catalog yet.'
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
              onClick={handleCreateProgram}
            >
              Add Program
            </Button>
          ) : undefined
        }
      />

      {/* 6. Program Form Modal */}
      <ProgramFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingProgram(null);
        }}
        program={editingProgram}
        onSuccess={handleFormSuccess}
      />

      {/* 7. Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setProgramToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Degree Program"
        type="destructive"
        confirmText="Delete Program"
        isLoading={deleteProgramMutation.isPending}
        message={
          <div>
            <p>
              Are you sure you want to delete program{' '}
              <strong className="text-slate-900 font-bold">
                {programToDelete?.code}
              </strong>{' '}
              ({programToDelete?.name})?
            </p>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Institutional referential integrity policy prevents deleting programs with currently
              enrolled students.
            </p>
          </div>
        }
      />
    </div>
  );
};
