import { useState, useEffect, useMemo, useRef, type FC, type ChangeEvent } from 'react';
import {
  Layers,
  Plus,
  Search,
  X,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Users,
  RotateCcw,
  Filter,
  Calendar,
  Clock,
  MapPin,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useTerms } from '../terms/useTerms';
import { useOfferings, useDeleteOffering } from './useOfferings';
import { OfferingFormModal } from './OfferingFormModal';
import { OfferingRosterModal } from './OfferingRosterModal';
import { EnrollModal } from '../enrollments/EnrollModal';
import type { CourseOffering, CourseOfferingQuery } from '../../types';

interface CapacityBarProps {
  enrolled: number;
  capacity: number;
  isFull?: boolean;
  availableSeats?: number;
}

const CapacityBar: FC<CapacityBarProps> = ({
  enrolled,
  capacity,
  isFull,
  availableSeats = Math.max(0, capacity - enrolled),
}) => {
  const percentage = capacity > 0 ? Math.min(100, Math.round((enrolled / capacity) * 100)) : 0;
  const full = isFull || availableSeats === 0 || enrolled >= capacity;

  let barColor = 'bg-flame';
  if (full) {
    barColor = 'bg-rose-500';
  } else if (percentage >= 85) {
    barColor = 'bg-amber-500';
  }

  return (
    <div className="w-36 space-y-1">
      <div className="flex items-center justify-between text-[11px] leading-tight">
        <span className="font-semibold text-champagne">
          {enrolled} / {capacity}
        </span>
        {full ? (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-950/60 text-rose-300 border border-rose-500/40">
            FULL
          </span>
        ) : (
          <span className="text-[10px] text-champagne-muted font-medium">
            {availableSeats} left
          </span>
        )}
      </div>
      <div className="h-2 w-full bg-canvas-surface rounded-full overflow-hidden border border-garnet/40">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export const OfferingsPage: FC = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';
  const canDelete = user?.role === 'ADMIN';

  // 1. Search & Filter State
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedTermId, setSelectedTermId] = useState('');

  // 2. Sorting & Pagination State
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);

  // 3. Modals State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOffering, setEditingOffering] = useState<CourseOffering | null>(null);
  const [rosterOfferingId, setRosterOfferingId] = useState<string | null>(null);
  const [enrollOfferingId, setEnrollOfferingId] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [offeringToDelete, setOfferingToDelete] = useState<CourseOffering | null>(null);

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

  const { data: termsData } = useTerms();

  const currentActiveTerm = useMemo(() => termsData?.find((t) => t.isCurrent), [termsData]);
  const totalAllOfferings = useMemo(
    () => termsData?.reduce((sum, t) => sum + (t._count?.offerings ?? 0), 0) ?? 0,
    [termsData],
  );

  const initialTermSetRef = useRef(false);

  // Default to currently active term on initial load
  useEffect(() => {
    if (!initialTermSetRef.current && termsData && termsData.length > 0) {
      const active = termsData.find((t) => t.isCurrent);
      if (active) {
        setSelectedTermId(active.id);
        initialTermSetRef.current = true;
      }
    }
  }, [termsData]);

  const queryParams: CourseOfferingQuery = useMemo(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      search: debouncedSearch.trim() || undefined,
      termId: selectedTermId || undefined,
    }),
    [page, limit, sortBy, sortOrder, debouncedSearch, selectedTermId],
  );

  const {
    data: offeringsData,
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = useOfferings(queryParams);

  const deleteOfferingMutation = useDeleteOffering();

  const handleSort = (columnKey: string, order: 'asc' | 'desc') => {
    setSortBy(columnKey);
    setSortOrder(order);
  };

  const handleTermChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedTermId(e.target.value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedTermId(currentActiveTerm?.id || '');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchInput || (selectedTermId && selectedTermId !== currentActiveTerm?.id),
  );

  const handleCreateOffering = () => {
    setEditingOffering(null);
    setIsFormOpen(true);
  };

  const handleEditOffering = (offering: CourseOffering) => {
    setEditingOffering(offering);
    setIsFormOpen(true);
  };

  const handleViewRoster = (offering: CourseOffering) => {
    setRosterOfferingId(offering.id);
  };

  const handlePromptDelete = (offering: CourseOffering) => {
    setOfferingToDelete(offering);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!offeringToDelete) return;
    try {
      const res = await deleteOfferingMutation.mutateAsync(offeringToDelete.id);
      setIsDeleteOpen(false);
      setOfferingToDelete(null);
      setSuccessMessage(
        res.message ||
          `Offering ${offeringToDelete.course?.code} - ${offeringToDelete.section} deleted successfully.`,
      );
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to delete course offering.');
      }
    }
  };

  const handleFormSuccess = (saved: CourseOffering) => {
    setSuccessMessage(
      editingOffering
        ? `Offering for ${saved.course?.code} (${saved.section}) updated successfully.`
        : `Offering for ${saved.course?.code} (${saved.section}) created successfully.`,
    );
  };

  const columns: ColumnDef<CourseOffering>[] = useMemo(
    () => [
      {
        id: 'section',
        header: 'Section',
        accessorKey: 'section',
        sortable: true,
        sortKey: 'section',
        width: '110px',
        cell: (item) => (
          <span className="font-mono font-bold text-champagne bg-canvas-surface px-2.5 py-1 rounded-md border border-garnet/40">
            {item.section}
          </span>
        ),
      },
      {
        id: 'course',
        header: 'Course Subject',
        accessorKey: 'course',
        sortable: false,
        width: '280px',
        cell: (item) => (
          <div className="flex flex-col min-w-0 py-0.5">
            <div className="flex items-center gap-2 flex-nowrap">
              <span className="font-mono font-bold text-champagne-light text-xs bg-canvas-surface px-2 py-0.5 rounded border border-garnet/40 whitespace-nowrap shrink-0 shadow-xs">
                {item.course?.code}
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-maroon/60 text-champagne-muted border border-garnet/40 whitespace-nowrap shrink-0">
                {item.course?.credits} {item.course?.credits === 1 ? 'Unit' : 'Units'}
              </span>
              {item.course?.department && (
                <span className="text-[10px] text-champagne-muted/70 truncate">
                  &bull; {item.course.department}
                </span>
              )}
            </div>
            <span className="text-xs font-medium text-champagne mt-1 line-clamp-2 leading-relaxed" title={item.course?.title}>
              {item.course?.title}
            </span>
          </div>
        ),
      },
      {
        id: 'term',
        header: 'Academic Term',
        accessorKey: 'term',
        sortable: false,
        width: '180px',
        cell: (item) => (
          <div className="flex items-center gap-1.5 text-xs text-champagne-muted">
            <Calendar className="w-3.5 h-3.5 text-flame shrink-0" />
            <span className="truncate">
              {item.term?.code} {item.term?.isCurrent ? '(Current)' : ''}
            </span>
          </div>
        ),
      },
      {
        id: 'instructor',
        header: 'Instructor',
        sortable: false,
        width: '160px',
        cell: (item) => (
          <div className="flex items-center gap-1.5 text-xs text-champagne">
            <UserCheck className="w-3.5 h-3.5 text-flame shrink-0" />
            <span className="truncate">
              {item.instructor
                ? `${item.instructor.firstName} ${item.instructor.lastName}`
                : 'Unassigned'}
            </span>
          </div>
        ),
      },
      {
        id: 'schedule_room',
        header: 'Schedule & Room',
        sortable: false,
        width: '180px',
        cell: (item) => (
          <div className="space-y-0.5 text-xs text-champagne-muted">
            {item.schedule && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-flame shrink-0" />
                <span className="truncate">{item.schedule}</span>
              </div>
            )}
            {item.room && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-flame shrink-0" />
                <span className="truncate">{item.room}</span>
              </div>
            )}
            {!item.schedule && !item.room && (
              <span className="text-champagne-muted/60 italic">TBD</span>
            )}
          </div>
        ),
      },
      {
        id: 'capacity',
        header: 'Seat Capacity',
        accessorKey: 'capacity',
        sortable: true,
        sortKey: 'capacity',
        width: '160px',
        cell: (item) => (
          <CapacityBar
            enrolled={item.enrolledCount ?? 0}
            capacity={item.capacity}
            isFull={item.isFull}
            availableSeats={item.availableSeats}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        align: 'right',
        width: '270px',
        cell: (item) => (
          <div
            className="flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleViewRoster(item)}
              title="View enrolled students roster"
              className="px-2.5 py-1 text-xs font-medium text-champagne border-garnet/40 hover:text-flame hover:border-flame"
            >
              <Users className="w-3.5 h-3.5 mr-1 text-flame" />
              <span>Roster</span>
            </Button>

            {canManage && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEnrollOfferingId(item.id)}
                title="Bulk enroll students into this section"
                className="px-2.5 py-1 text-xs font-medium text-flame border-flame/40 hover:bg-flame/15 hover:border-flame"
              >
                <UserCheck className="w-3.5 h-3.5 mr-1 text-flame" />
                <span>Enroll</span>
              </Button>
            )}

            {canManage && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleEditOffering(item)}
                title="Edit offering details"
                className="px-2 py-1 text-xs font-medium text-flame hover:bg-maroon-dark/60 hover:text-champagne"
              >
                <Edit2 className="w-3.5 h-3.5 mr-1" />
                <span>Edit</span>
              </Button>
            )}

            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handlePromptDelete(item)}
                title="Delete offering"
                className="px-2 py-1 text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        ),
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
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-champagne-light">
                Course Offerings
              </h1>
              <p className="text-xs text-champagne-muted mt-0.5">
                Scheduled term class sections, seat availability tracking, and enrolled rosters.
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
              onClick={handleCreateOffering}
            >
              Create Offering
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
                  (fetchError instanceof Error
                    ? fetchError.message
                    : 'Failed to load course offerings.')}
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

      {/* 4. Search and Filter Bar */}
      <div className="bg-maroon-dark/70 rounded-xl border border-garnet/30 p-4 shadow-md shadow-black/20 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search by section, course code or title..."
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

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-72">
              <Select
                aria-label="Filter by Academic Term"
                value={selectedTermId}
                onChange={handleTermChange}
                className="text-xs py-1.5"
              >
                <option value="">All Academic Terms ({totalAllOfferings} Total)</option>
                {termsData?.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.code} - {term.name} {term.isCurrent ? '(Current)' : ''} ({term._count?.offerings ?? 0} Offerings)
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
                className="text-xs text-champagne-muted hover:text-champagne"
              >
                Reset Filters
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-champagne-muted pt-2 border-t border-garnet/20">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-champagne-muted" />
            <span>
              {selectedTermId ? (
                <>
                  Showing offerings for{' '}
                  <strong className="text-champagne font-bold">
                    {termsData?.find((t) => t.id === selectedTermId)?.name || 'Selected Term'}
                  </strong>{' '}
                  ({offeringsData?.meta?.total ?? 0} offerings)
                  {selectedTermId === currentActiveTerm?.id && (
                    <span className="ml-1.5 text-champagne-muted">
                      &bull; {totalAllOfferings} total across all terms
                    </span>
                  )}
                </>
              ) : (
                <>
                  Total catalog offerings across all terms:{' '}
                  <strong className="text-champagne font-bold">
                    {offeringsData?.meta?.total ?? 0}
                  </strong>{' '}
                  ({currentActiveTerm?._count?.offerings ?? 0} in active term)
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

      {/* 5. Offerings DataTable */}
      <DataTable<CourseOffering>
        data={offeringsData?.data || []}
        columns={columns}
        isLoading={isLoading}
        loadingRowCount={5}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        keyExtractor={(item) => item.id}
        emptyMessage="No course offerings found"
        emptyDescription={
          hasActiveFilters
            ? 'No course offerings match the active search query or term filter.'
            : 'No course offerings have been scheduled yet.'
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
              onClick={handleCreateOffering}
            >
              Create Offering
            </Button>
          ) : undefined
        }
        pagination={
          offeringsData?.meta
            ? {
                meta: offeringsData.meta,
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

      {/* 6. Offering Form Modal */}
      <OfferingFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingOffering(null);
        }}
        offering={editingOffering}
        onSuccess={handleFormSuccess}
      />

      {/* 7. Offering Roster Modal */}
      <OfferingRosterModal
        isOpen={!!rosterOfferingId}
        onClose={() => setRosterOfferingId(null)}
        offeringId={rosterOfferingId}
        onEnrollStudents={(id) => setEnrollOfferingId(id)}
      />

      {/* 8. Bulk Enroll Modal */}
      <EnrollModal
        isOpen={!!enrollOfferingId}
        onClose={() => setEnrollOfferingId(null)}
        preselectedOfferingId={enrollOfferingId}
        onSuccess={() => {
          setSuccessMessage('Students enrolled into section successfully.');
        }}
      />

      {/* 9. Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setOfferingToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Course Offering Section"
        type="destructive"
        confirmText="Delete Section"
        isLoading={deleteOfferingMutation.isPending}
        message={
          <div>
            <p>
              Are you sure you want to delete offering{' '}
              <strong className="text-champagne font-bold">
                {offeringToDelete?.course?.code} - Section {offeringToDelete?.section}
              </strong>
              ?
            </p>
            <p className="mt-2 text-xs text-champagne-muted leading-relaxed">
              Institutional policy prevents deleting course sections with active student
              enrollments. Students must be reassigned or dropped first.
            </p>
          </div>
        }
      />
    </div>
  );
};
