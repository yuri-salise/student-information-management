import { useState, useEffect, useMemo, type FC, type ChangeEvent } from 'react';
import {
  Users,
  Plus,
  Search,
  X,
  Filter,
  Eye,
  Edit2,
  UserMinus,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useStudents, usePrograms, useDeleteStudent } from './useStudents';
import { StudentFormModal } from './StudentFormModal';
import { StudentDetailModal } from './StudentDetailModal';
import { ProvisionAccountModal } from './ProvisionAccountModal';
import type { Student, StudentQuery, StudentStatus } from '../../types/student';

export const StudentsPage: FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';

  // 1. Search & Filter State
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedYearLevel, setSelectedYearLevel] = useState<number | ''>('');
  const [selectedStatus, setSelectedStatus] = useState<StudentStatus | ''>('');

  // 2. Sorting & Pagination State
  const [sortBy, setSortBy] = useState<string>('studentNumber');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);

  // 3. UI Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [studentToDeactivate, setStudentToDeactivate] = useState<Student | null>(null);
  const [isProvisionOpen, setIsProvisionOpen] = useState(false);
  const [studentToProvision, setStudentToProvision] = useState<Student | null>(null);

  // 4. Notification Banners
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 300ms Debounce on Search Input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Programs for filter dropdown
  const { data: programs = [] } = usePrograms();

  // Primary Data Query
  const queryParams: StudentQuery = useMemo(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      search: debouncedSearch.trim() || undefined,
      programId: selectedProgram || undefined,
      yearLevel: typeof selectedYearLevel === 'number' ? selectedYearLevel : undefined,
      status: selectedStatus || undefined,
    }),
    [page, limit, sortBy, sortOrder, debouncedSearch, selectedProgram, selectedYearLevel, selectedStatus],
  );

  const {
    data: studentsData,
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = useStudents(queryParams);

  const deleteStudentMutation = useDeleteStudent();

  // Handlers
  const handleSort = (columnKey: string, order: 'asc' | 'desc') => {
    setSortBy(columnKey);
    setSortOrder(order);
  };

  const handleProgramChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedProgram(e.target.value);
    setPage(1);
  };

  const handleYearLevelChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value ? Number(e.target.value) : '';
    setSelectedYearLevel(val);
    setPage(1);
  };

  const handleStatusChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedStatus(e.target.value as StudentStatus | '');
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedProgram('');
    setSelectedYearLevel('');
    setSelectedStatus('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchInput || selectedProgram || selectedYearLevel || selectedStatus,
  );

  const handleCreateStudent = () => {
    setEditingStudent(null);
    setIsFormOpen(true);
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
    setIsFormOpen(true);
  };

  const handleViewStudent = (student: Student) => {
    setSelectedStudentId(student.id);
    setIsDetailOpen(true);
  };

  const handleOpenProvision = (student: Student) => {
    setStudentToProvision(student);
    setIsProvisionOpen(true);
  };

  const handlePromptDeactivate = (student: Student) => {
    setStudentToDeactivate(student);
    setIsDeactivateOpen(true);
  };

  const handleConfirmDeactivate = async () => {
    if (!studentToDeactivate) return;
    try {
      const res = await deleteStudentMutation.mutateAsync(studentToDeactivate.id);
      setIsDeactivateOpen(false);
      setStudentToDeactivate(null);
      setSuccessMessage(res.message || 'Student status updated successfully.');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to deactivate student record.');
      }
    }
  };

  const handleFormSuccess = (savedStudent: Student) => {
    setSuccessMessage(
      editingStudent
        ? `Student "${savedStudent.studentNumber}" (${savedStudent.firstName} ${savedStudent.lastName}) updated successfully.`
        : `Student "${savedStudent.studentNumber}" (${savedStudent.firstName} ${savedStudent.lastName}) registered successfully.`,
    );
  };

  // Table Columns Definition
  const columns: ColumnDef<Student>[] = useMemo(
    () => [
      {
        id: 'studentNumber',
        header: 'Student ID',
        accessorKey: 'studentNumber',
        sortable: true,
        sortKey: 'studentNumber',
        width: '150px',
        cell: (student) => (
          <span className="font-mono font-bold text-champagne bg-canvas-surface px-2 py-0.5 rounded border border-garnet/40">
            {student.studentNumber}
          </span>
        ),
      },
      {
        id: 'name',
        header: 'Student Name',
        sortable: true,
        sortKey: 'lastName',
        cell: (student) => (
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-champagne group-hover:text-flame transition-colors">
              {student.lastName}, {student.firstName}
            </span>
            <span className="text-xs text-champagne-muted truncate">{student.email}</span>
          </div>
        ),
      },
      {
        id: 'program',
        header: 'Degree Program',
        sortable: false,
        cell: (student) => (
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-champagne">
              {student.program?.code || '—'}
            </span>
            <span className="text-xs text-champagne-muted truncate max-w-[200px]">
              {student.program?.name || 'Unassigned Program'}
            </span>
          </div>
        ),
      },
      {
        id: 'yearLevel',
        header: 'Year Level',
        sortable: true,
        sortKey: 'yearLevel',
        align: 'center',
        width: '120px',
        cell: (student) => (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-maroon-dark/60 text-champagne border border-garnet/40">
            Year {student.yearLevel}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        sortable: true,
        sortKey: 'status',
        align: 'center',
        width: '130px',
        cell: (student) => <StatusBadge status={student.status} size="sm" />,
      },
      {
        id: 'portalAccount',
        header: 'Portal Access',
        align: 'center',
        width: '140px',
        cell: (student) => {
          if (student.user) {
            return (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  student.user.isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                {student.user.isActive ? 'Active' : 'Disabled'}
              </span>
            );
          }
          return canManage ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenProvision(student);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-flame/15 text-flame hover:bg-flame/25 border border-flame/30 transition-colors"
              title="Create student portal login credentials"
            >
              <Plus className="w-3 h-3" />
              <span>Create Login</span>
            </button>
          ) : (
            <span className="text-xs text-champagne/40 italic">No Login</span>
          );
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        align: 'right',
        width: '200px',
        cell: (student) => (
          <div
            className="flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleViewStudent(student)}
              title="View student profile"
              className="px-2.5 py-1 text-xs font-medium"
            >
              <Eye className="w-3.5 h-3.5 mr-1" />
              <span>View</span>
            </Button>

            {canManage && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEditStudent(student)}
                  title="Edit student record"
                  className="px-2.5 py-1 text-xs font-medium text-flame hover:text-champagne hover:border-flame"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1" />
                  <span>Edit</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePromptDeactivate(student)}
                  title="Deactivate student"
                  className="px-2 py-1 text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300"
                >
                  <UserMinus className="w-3.5 h-3.5 mr-1" />
                  <span>Deactivate</span>
                </Button>
              </>
            )}
          </div>
        ),
      },
    ],
    [canManage],
  );

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-garnet to-maroon border border-flame/30 flex items-center justify-center text-white shadow-md shadow-black/20">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-champagne-light">
                Student Directory
              </h1>
              <p className="text-xs text-champagne-muted mt-0.5">
                Authoritative student records, academic standings, and demographic profiles.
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
              onClick={handleCreateStudent}
            >
              Register Student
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
              <span className="font-bold block text-rose-800 dark:text-rose-300">Error</span>
              <span>
                {errorMessage ||
                  (fetchError instanceof Error ? fetchError.message : 'Failed to retrieve students.')}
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

      {/* 4. Filter Toolbar */}
      <div className="bg-maroon-dark/70 rounded-xl border border-garnet/30 p-4 shadow-md shadow-black/20 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Debounced Search Bar */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search by student #, name, or email..."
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

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Program Filter */}
            <div className="w-44">
              <Select
                aria-label="Filter by degree program"
                value={selectedProgram}
                onChange={handleProgramChange}
                className="text-xs py-1.5"
              >
                <option value="">All Programs</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </Select>
            </div>

            {/* Year Level Filter */}
            <div className="w-36">
              <Select
                aria-label="Filter by year level"
                value={selectedYearLevel}
                onChange={handleYearLevelChange}
                className="text-xs py-1.5"
              >
                <option value="">All Year Levels</option>
                <option value="1">Year 1</option>
                <option value="2">Year 2</option>
                <option value="3">Year 3</option>
                <option value="4">Year 4</option>
                <option value="5">Year 5</option>
              </Select>
            </div>

            {/* Status Filter */}
            <div className="w-36">
              <Select
                aria-label="Filter by academic status"
                value={selectedStatus}
                onChange={handleStatusChange}
                className="text-xs py-1.5"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="GRADUATED">Graduated</option>
                <option value="SUSPENDED">Suspended</option>
              </Select>
            </div>

            {/* Reset Filters Button */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                className="text-xs text-champagne-muted hover:text-champagne"
              >
                Reset Filters
              </Button>
            )}
          </div>
        </div>

        {/* Results summary counter */}
        <div className="flex items-center justify-between text-xs text-champagne-muted pt-2 border-t border-garnet/20">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-champagne-muted" />
            <span>
              {hasActiveFilters ? (
                <>
                  Filtered results:{' '}
                  <strong className="text-champagne font-bold">
                    {studentsData?.meta?.total ?? 0}
                  </strong>{' '}
                  matching student(s)
                </>
              ) : (
                <>
                  Total enrolled students:{' '}
                  <strong className="text-champagne font-bold">
                    {studentsData?.meta?.total ?? 0}
                  </strong>
                </>
              )}
            </span>
          </div>

          {debouncedSearch && (
            <span className="italic">
              Searching for: &ldquo;{debouncedSearch}&rdquo;
            </span>
          )}
        </div>
      </div>

      {/* 5. Primary DataTable */}
      <DataTable<Student>
        data={studentsData?.data || []}
        columns={columns}
        isLoading={isLoading}
        loadingRowCount={5}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onRowClick={(student) => handleViewStudent(student)}
        emptyMessage="No students found"
        emptyDescription={
          hasActiveFilters
            ? 'No student records match the active search query or filters. Try adjusting your search criteria.'
            : 'No student records exist in the database yet. Click "Register Student" to add the first record.'
        }
        emptyAction={
          hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Clear All Filters
            </Button>
          ) : canManage ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleCreateStudent}
            >
              Register Student
            </Button>
          ) : undefined
        }
        pagination={
          studentsData?.meta
            ? {
                meta: studentsData.meta,
                onPageChange: (p) => setPage(p),
                onLimitChange: (l) => {
                  setLimit(l);
                  setPage(1);
                },
                limitOptions: [10, 25, 50],
              }
            : undefined
        }
      />

      {/* 6. Modals */}
      {/* Create / Edit Form Modal */}
      <StudentFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingStudent(null);
        }}
        student={editingStudent}
        onSuccess={handleFormSuccess}
      />

      {/* Detailed Profile View Modal */}
      <StudentDetailModal
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedStudentId(null);
        }}
        studentId={selectedStudentId}
        canEdit={canManage}
        onEdit={(st) => {
          setIsDetailOpen(false);
          handleEditStudent(st);
        }}
      />

      {/* Deactivation Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeactivateOpen}
        onClose={() => {
          setIsDeactivateOpen(false);
          setStudentToDeactivate(null);
        }}
        onConfirm={handleConfirmDeactivate}
        title="Deactivate Student Record"
        type="destructive"
        confirmText="Deactivate"
        isLoading={deleteStudentMutation.isPending}
        message={
          <div>
            <p>
              Are you sure you want to deactivate or remove student{' '}
              <strong className="text-champagne font-bold">
                {studentToDeactivate?.studentNumber}
              </strong>{' '}
              ({studentToDeactivate?.firstName} {studentToDeactivate?.lastName})?
            </p>
            <p className="mt-2 text-xs text-champagne-muted leading-relaxed">
              If this student has historical enrollment or grade records, their status will be
              automatically updated to <strong className="text-champagne">INACTIVE</strong> to
              safeguard institutional academic integrity.
            </p>
          </div>
        }
      />

      {/* Provision Student Portal Account Modal */}
      <ProvisionAccountModal
        isOpen={isProvisionOpen}
        onClose={() => {
          setIsProvisionOpen(false);
          setStudentToProvision(null);
        }}
        student={studentToProvision}
        onSuccess={() => {
          setSuccessMessage(
            `Portal account provisioned successfully for ${studentToProvision?.firstName} ${studentToProvision?.lastName}.`,
          );
          refetch();
        }}
      />
    </div>
  );
};
