import { useState, useEffect, useMemo, type FC, type ChangeEvent } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  X,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Layers,
  RotateCcw,
  Filter,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useCourses, useDeleteCourse } from './useCourses';
import { CourseFormModal } from './CourseFormModal';
import type { Course, CourseQuery } from '../../types';

const COMMON_DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'General Education',
];

export const CoursesPage: FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';
  const canDelete = user?.role === 'ADMIN';

  // 1. Search & Filter State
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');

  // 2. Sorting & Pagination State
  const [sortBy, setSortBy] = useState<string>('code');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);

  // 3. Modals State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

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

  const queryParams: CourseQuery = useMemo(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      search: debouncedSearch.trim() || undefined,
      department: selectedDepartment || undefined,
    }),
    [page, limit, sortBy, sortOrder, debouncedSearch, selectedDepartment],
  );

  const {
    data: coursesData,
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = useCourses(queryParams);

  const deleteCourseMutation = useDeleteCourse();

  const handleSort = (columnKey: string, order: 'asc' | 'desc') => {
    setSortBy(columnKey);
    setSortOrder(order);
  };

  const handleDepartmentChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedDepartment(e.target.value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedDepartment('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(searchInput || selectedDepartment);

  const handleCreateCourse = () => {
    setEditingCourse(null);
    setIsFormOpen(true);
  };

  const handleEditCourse = (course: Course) => {
    setEditingCourse(course);
    setIsFormOpen(true);
  };

  const handlePromptDelete = (course: Course) => {
    setCourseToDelete(course);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!courseToDelete) return;
    try {
      const res = await deleteCourseMutation.mutateAsync(courseToDelete.id);
      setIsDeleteOpen(false);
      setCourseToDelete(null);
      setSuccessMessage(res.message || `Course "${courseToDelete.code}" deleted successfully.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to delete course record.');
      }
    }
  };

  const handleFormSuccess = (saved: Course) => {
    setSuccessMessage(
      editingCourse
        ? `Course "${saved.code}" updated successfully.`
        : `Course "${saved.code}" added to catalog successfully.`,
    );
  };

  const columns: ColumnDef<Course>[] = useMemo(
    () => [
      {
        id: 'code',
        header: 'Course Code',
        accessorKey: 'code',
        sortable: true,
        sortKey: 'code',
        width: '140px',
        cell: (c) => (
          <span className="font-mono font-bold text-slate-900 bg-slate-100/90 px-2.5 py-1 rounded-md border border-slate-200">
            {c.code}
          </span>
        ),
      },
      {
        id: 'title',
        header: 'Course Title',
        accessorKey: 'title',
        sortable: true,
        sortKey: 'title',
        cell: (c) => (
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-slate-900">{c.title}</span>
            {c.description && (
              <span className="text-xs text-slate-500 mt-0.5 line-clamp-1 max-w-lg">
                {c.description}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'credits',
        header: 'Units',
        accessorKey: 'credits',
        sortable: true,
        sortKey: 'credits',
        align: 'center',
        width: '100px',
        cell: (c) => (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
            {c.credits} {c.credits === 1 ? 'Unit' : 'Units'}
          </span>
        ),
      },
      {
        id: 'department',
        header: 'Department',
        accessorKey: 'department',
        sortable: true,
        sortKey: 'department',
        width: '200px',
        cell: (c) => (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {c.department || 'Unassigned'}
          </span>
        ),
      },
      {
        id: 'offerings',
        header: 'Offerings',
        sortable: false,
        align: 'center',
        width: '130px',
        cell: (c) => (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span>{c._count?.offerings ?? 0}</span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        align: 'right',
        width: '160px',
        cell: (c) => {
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
                  onClick={() => handleEditCourse(c)}
                  title="Edit course"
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
                  onClick={() => handlePromptDelete(c)}
                  title="Delete course"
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
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Course Catalog
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Curricular subjects, academic unit allocations, and scheduled section offerings.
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
              onClick={handleCreateCourse}
            >
              Add Course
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
                  (fetchError instanceof Error ? fetchError.message : 'Failed to load courses.')}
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

      {/* 4. Search and Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search courses by code or title..."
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

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-56">
              <Select
                aria-label="Filter by department"
                value={selectedDepartment}
                onChange={handleDepartmentChange}
                className="text-xs py-1.5"
              >
                <option value="">All Departments</option>
                {COMMON_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                className="text-xs text-slate-600 hover:text-slate-900"
              >
                Reset Filters
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {hasActiveFilters ? (
                <>
                  Filtered results:{' '}
                  <strong className="text-slate-800">
                    {coursesData?.meta?.total ?? 0}
                  </strong>{' '}
                  matching course(s)
                </>
              ) : (
                <>
                  Total catalog courses:{' '}
                  <strong className="text-slate-800">
                    {coursesData?.meta?.total ?? 0}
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

      {/* 5. Courses DataTable */}
      <DataTable<Course>
        data={coursesData?.data || []}
        columns={columns}
        isLoading={isLoading}
        loadingRowCount={5}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        keyExtractor={(c) => c.id}
        emptyMessage="No courses found"
        emptyDescription={
          hasActiveFilters
            ? 'No courses match the active search query or department filter.'
            : 'No courses have been added to the catalog yet.'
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
              onClick={handleCreateCourse}
            >
              Add Course
            </Button>
          ) : undefined
        }
        pagination={
          coursesData?.meta
            ? {
                meta: coursesData.meta,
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

      {/* 6. Course Form Modal */}
      <CourseFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingCourse(null);
        }}
        course={editingCourse}
        onSuccess={handleFormSuccess}
      />

      {/* 7. Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setCourseToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Course from Catalog"
        type="destructive"
        confirmText="Delete Course"
        isLoading={deleteCourseMutation.isPending}
        message={
          <div>
            <p>
              Are you sure you want to delete course{' '}
              <strong className="text-slate-900 font-bold">
                {courseToDelete?.code}
              </strong>{' '}
              ({courseToDelete?.title})?
            </p>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Institutional referential integrity policy prevents deleting courses with existing
              term course offerings.
            </p>
          </div>
        }
      />
    </div>
  );
};
