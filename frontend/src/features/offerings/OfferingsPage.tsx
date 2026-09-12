import { useState, useEffect, useMemo, type FC, type ChangeEvent } from 'react';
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

  let barColor = 'bg-indigo-600';
  if (full) {
    barColor = 'bg-rose-500';
  } else if (percentage >= 85) {
    barColor = 'bg-amber-500';
  }

  return (
    <div className="w-36 space-y-1">
      <div className="flex items-center justify-between text-[11px] leading-tight">
        <span className="font-semibold text-slate-800">
          {enrolled} / {capacity}
        </span>
        {full ? (
          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
            FULL
          </span>
        ) : (
          <span className="text-[10px] text-slate-500 font-medium">
            {availableSeats} left
          </span>
        )}
      </div>
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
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
    setSelectedTermId('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(searchInput || selectedTermId);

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
          <span className="font-mono font-bold text-slate-900 bg-slate-100/90 px-2.5 py-1 rounded-md border border-slate-200">
            {item.section}
          </span>
        ),
      },
      {
        id: 'course',
        header: 'Course Subject',
        accessorKey: 'course',
        sortable: false,
        cell: (item) => (
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-slate-900 text-xs">
                {item.course?.code}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                {item.course?.credits} {item.course?.credits === 1 ? 'Unit' : 'Units'}
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-800 mt-0.5 line-clamp-1">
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
          <div className="flex items-center gap-1.5 text-xs text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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
          <div className="flex items-center gap-1.5 text-xs text-slate-700">
            <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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
          <div className="space-y-0.5 text-xs text-slate-600">
            {item.schedule && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{item.schedule}</span>
              </div>
            )}
            {item.room && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{item.room}</span>
              </div>
            )}
            {!item.schedule && !item.room && (
              <span className="text-slate-400 italic">TBD</span>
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
        width: '210px',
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
              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-indigo-600 hover:border-indigo-300"
            >
              <Users className="w-3.5 h-3.5 mr-1 text-indigo-500" />
              <span>Roster</span>
            </Button>

            {canManage && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleEditOffering(item)}
                title="Edit offering details"
                className="px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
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
                className="px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700"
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
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Course Offerings
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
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
              placeholder="Search by section, course code or title..."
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
            <div className="w-64">
              <Select
                aria-label="Filter by Academic Term"
                value={selectedTermId}
                onChange={handleTermChange}
                className="text-xs py-1.5"
              >
                <option value="">All Academic Terms</option>
                {termsData?.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.code} - {term.name} {term.isCurrent ? '(Current)' : ''}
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
                    {offeringsData?.meta?.total ?? 0}
                  </strong>{' '}
                  matching offering(s)
                </>
              ) : (
                <>
                  Total active offerings:{' '}
                  <strong className="text-slate-800">
                    {offeringsData?.meta?.total ?? 0}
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
      />

      {/* 8. Delete Confirmation Dialog */}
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
              <strong className="text-slate-900 font-bold">
                {offeringToDelete?.course?.code} - Section {offeringToDelete?.section}
              </strong>
              ?
            </p>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Institutional policy prevents deleting course sections with active student
              enrollments. Students must be reassigned or dropped first.
            </p>
          </div>
        }
      />
    </div>
  );
};
