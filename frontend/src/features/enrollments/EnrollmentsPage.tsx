import { useState, useMemo, type FC, type ChangeEvent } from 'react';
import {
  ClipboardList,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  Calendar,
  RotateCcw,
  Filter,
  GraduationCap,
  Award,
  BookOpen,
  UserMinus,
  Trash2,
  Clock,
  MapPin,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useTerms } from '../terms/useTerms';
import { useStudents } from '../students/useStudents';
import { useOfferings } from '../offerings/useOfferings';
import { useEnrollments, useUpdateEnrollment, useDeleteEnrollment } from './useEnrollments';
import { EnrollModal } from './EnrollModal';
import type { Enrollment, EnrollmentQuery, EnrollmentStatus } from '../../types';

export const EnrollmentsPage: FC = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const canDelete = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';
  const canEnroll = user?.role === 'ADMIN' || user?.role === 'REGISTRAR' || user?.role === 'STUDENT';

  // 1. Filter State
  const [selectedTermId, setSelectedTermId] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>('');

  // 2. Pagination & Sorting State
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [sortBy, setSortBy] = useState<string>('enrolledAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // 3. Modals State
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [isDropDialogOpen, setIsDropDialogOpen] = useState(false);
  const [enrollmentToDrop, setEnrollmentToDrop] = useState<Enrollment | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [enrollmentToDelete, setEnrollmentToDelete] = useState<Enrollment | null>(null);

  // 4. Notification Banners
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: termsData } = useTerms();
  const { data: studentsData } = useStudents({
    limit: 100,
    status: 'ACTIVE',
  });
  const { data: offeringsData } = useOfferings({
    limit: 100,
    termId: selectedTermId || undefined,
  });

  // Query for student metrics to ensure all student enrollments (up to limit 100) are captured
  const { data: studentMetricsData } = useEnrollments({
    limit: 100,
  });

  const queryParams: EnrollmentQuery = useMemo(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      termId: selectedTermId || undefined,
      status: (selectedStatus as EnrollmentStatus) || undefined,
      studentId: !isStudent && selectedStudentId ? selectedStudentId : undefined,
      courseOfferingId: selectedOfferingId || undefined,
    }),
    [
      page,
      limit,
      sortBy,
      sortOrder,
      selectedTermId,
      selectedStatus,
      isStudent,
      selectedStudentId,
      selectedOfferingId,
    ],
  );

  const {
    data: enrollmentsData,
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = useEnrollments(queryParams);

  const updateEnrollmentMutation = useUpdateEnrollment();
  const deleteEnrollmentMutation = useDeleteEnrollment();

  const handleSort = (columnKey: string, order: 'asc' | 'desc') => {
    setSortBy(columnKey);
    setSortOrder(order);
  };

  const handleTermChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedTermId(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedStatus(e.target.value);
    setPage(1);
  };

  const handleStudentChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedStudentId(e.target.value);
    setPage(1);
  };

  const handleOfferingChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedOfferingId(e.target.value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSelectedTermId('');
    setSelectedStatus('');
    setSelectedStudentId('');
    setSelectedOfferingId('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    selectedTermId || selectedStatus || selectedStudentId || selectedOfferingId,
  );

  // Drop course handler
  const handlePromptDrop = (enrollment: Enrollment) => {
    setEnrollmentToDrop(enrollment);
    setIsDropDialogOpen(true);
  };

  const handleConfirmDrop = async () => {
    if (!enrollmentToDrop) return;
    try {
      await updateEnrollmentMutation.mutateAsync({
        id: enrollmentToDrop.id,
        data: { status: 'DROPPED' },
      });
      setIsDropDialogOpen(false);
      const courseName = enrollmentToDrop.courseOffering?.course?.code || 'course';
      setEnrollmentToDrop(null);
      setSuccessMessage(`Successfully dropped course ${courseName}.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to drop course enrollment.');
      }
    }
  };

  // Delete enrollment handler (Admin / Registrar only)
  const handlePromptDelete = (enrollment: Enrollment) => {
    setEnrollmentToDelete(enrollment);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!enrollmentToDelete) return;
    try {
      const res = await deleteEnrollmentMutation.mutateAsync(enrollmentToDelete.id);
      setIsDeleteDialogOpen(false);
      setEnrollmentToDelete(null);
      setSuccessMessage(res.message || 'Enrollment record deleted successfully.');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to delete enrollment record.');
      }
    }
  };

  // Student metrics
  const studentMetrics = useMemo(() => {
    const list = isStudent ? (studentMetricsData?.data || []) : (enrollmentsData?.data || []);
    const active = list.filter((e) => e.status === 'ENROLLED');
    const dropped = list.filter((e) => e.status === 'DROPPED');
    const completed = list.filter((e) => e.status === 'COMPLETED');
    const totalUnits = active.reduce(
      (sum, e) => sum + (e.courseOffering?.course?.credits ?? 0),
      0,
    );
    return {
      activeCount: active.length,
      droppedCount: dropped.length,
      completedCount: completed.length,
      totalUnits,
    };
  }, [isStudent, studentMetricsData, enrollmentsData]);

  // Columns definition
  const columns: ColumnDef<Enrollment>[] = useMemo(() => {
    const cols: ColumnDef<Enrollment>[] = [];

    // Student column (only if user is not a student)
    if (!isStudent) {
      cols.push({
        id: 'student',
        header: 'Student',
        sortable: false,
        width: '220px',
        cell: (item) => (
          <div className="flex flex-col min-w-0">
            <span className="font-mono font-bold text-champagne text-xs">
              {item.student?.studentNumber || 'N/A'}
            </span>
            <span className="font-semibold text-champagne-light text-xs mt-0.5 truncate">
              {item.student?.lastName}, {item.student?.firstName}
            </span>
            {item.student?.yearLevel && (
              <span className="text-[11px] text-champagne-muted">
                Year {item.student.yearLevel}
              </span>
            )}
          </div>
        ),
      });
    }

    // Course Offering Details
    cols.push(
      {
        id: 'course',
        header: 'Course Subject & Section',
        sortable: false,
        width: '320px',
        cell: (item) => (
          <div className="flex flex-col min-w-0 py-0.5">
            <div className="flex items-center gap-2 flex-nowrap">
              <span className="font-mono font-bold text-champagne-light text-xs bg-canvas-surface px-2 py-0.5 rounded border border-garnet/40 whitespace-nowrap shrink-0 shadow-xs">
                {item.courseOffering?.course?.code}
              </span>
              <span className="font-mono font-semibold text-flame text-xs bg-flame/10 px-2 py-0.5 rounded border border-flame/30 whitespace-nowrap shrink-0">
                Sec. {item.courseOffering?.section}
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-maroon/60 text-champagne-muted border border-garnet/40 whitespace-nowrap shrink-0">
                {item.courseOffering?.course?.credits} {item.courseOffering?.course?.credits === 1 ? 'Unit' : 'Units'}
              </span>
            </div>
            <span
              className="text-xs font-medium text-champagne mt-1.5 line-clamp-2 leading-relaxed"
              title={item.courseOffering?.course?.title}
            >
              {item.courseOffering?.course?.title}
            </span>
            {item.courseOffering?.course?.department && (
              <span className="text-[10px] text-champagne-muted/70 truncate mt-0.5">
                {item.courseOffering.course.department}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'term',
        header: 'Academic Term',
        sortable: false,
        width: '140px',
        cell: (item) => (
          <div className="flex items-center gap-1.5 text-xs text-champagne-muted whitespace-nowrap">
            <Calendar className="w-3.5 h-3.5 text-flame shrink-0" />
            <span className="font-medium text-champagne-light">{item.courseOffering?.term?.code}</span>
          </div>
        ),
      },
      {
        id: 'schedule_room',
        header: 'Schedule & Room',
        sortable: false,
        width: '180px',
        cell: (item) => (
          <div className="space-y-1 text-xs text-champagne-muted">
            {item.courseOffering?.schedule && (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 text-flame shrink-0" />
                <span className="font-medium text-champagne-light truncate">{item.courseOffering.schedule}</span>
              </div>
            )}
            {item.courseOffering?.room && (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <MapPin className="w-3.5 h-3.5 text-flame/80 shrink-0" />
                <span className="truncate">{item.courseOffering.room}</span>
              </div>
            )}
            {!item.courseOffering?.schedule && !item.courseOffering?.room && (
              <span className="text-champagne-muted/60 italic">TBD</span>
            )}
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
            <span className="truncate font-medium">
              {item.courseOffering?.instructor
                ? `${item.courseOffering.instructor.firstName} ${item.courseOffering.instructor.lastName}`
                : 'Unassigned'}
            </span>
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorKey: 'status',
        sortable: true,
        sortKey: 'status',
        align: 'center',
        width: '110px',
        cell: (item) => <StatusBadge status={item.status} size="sm" />,
      },
      {
        id: 'grade',
        header: 'Grade',
        sortable: false,
        align: 'center',
        width: '110px',
        cell: (item) => (
          <div>
            {item.grade ? (
              <span className="inline-flex items-center gap-1 font-mono text-emerald-300 font-bold bg-emerald-950/40 px-2 py-0.5 rounded text-xs border border-emerald-500/40 whitespace-nowrap">
                {item.grade.numericGrade.toFixed(2)}{' '}
                {item.grade.letterGrade ? `(${item.grade.letterGrade})` : ''}
              </span>
            ) : (
              <span className="text-champagne-muted/60 text-xs italic">Pending</span>
            )}
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        align: 'right',
        width: '130px',
        cell: (item) => {
          const canDrop =
            item.status === 'ENROLLED' &&
            (user?.role === 'ADMIN' ||
              user?.role === 'REGISTRAR' ||
              (user?.role === 'STUDENT' && Boolean(user.student?.id && item.studentId === user.student.id)));

          return (
            <div
              className="flex items-center justify-end gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              {canDrop && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePromptDrop(item)}
                  title="Drop course registration"
                  className="px-2.5 py-1 text-xs font-medium text-amber-400 hover:text-champagne hover:border-amber-400 whitespace-nowrap"
                >
                  <UserMinus className="w-3.5 h-3.5 mr-1" />
                  <span>Drop</span>
                </Button>
              )}

              {canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePromptDelete(item)}
                  title="Delete enrollment record"
                  className="px-2 py-1 text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          );
        },
      },
    );

    return cols;
  }, [isStudent, canDelete, user]);

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-garnet to-maroon border border-flame/30 flex items-center justify-center text-white shadow-md shadow-black/20">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-champagne-light">
                {isStudent ? 'My Enrolled Courses' : 'Enrollment Management'}
              </h1>
              <p className="text-xs text-champagne-muted mt-0.5">
                {isStudent
                  ? 'Manage your academic registrations, class schedules, and self-service course enrollments.'
                  : 'Institutional student course registrations, section rosters, and status evaluations.'}
              </p>
            </div>
          </div>
        </div>

        {canEnroll && (
          <div>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsEnrollModalOpen(true)}
            >
              {isStudent ? 'Enroll in Courses' : 'Course Enrollment & Bulk Actions'}
            </Button>
          </div>
        )}
      </div>

      {/* 2. Student Self-Service Summary Cards */}
      {isStudent && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-maroon-dark/80 rounded-xl border border-garnet/30 p-3.5 shadow-md shadow-black/20">
            <div className="flex items-center gap-2 text-champagne-muted text-xs font-medium">
              <GraduationCap className="w-4 h-4 text-flame" />
              <span>Student ID</span>
            </div>
            <div className="font-mono text-base font-bold text-champagne-light mt-1">
              {user?.student?.studentNumber || 'N/A'}
            </div>
          </div>

          <div className="bg-maroon-dark/80 rounded-xl border border-garnet/30 p-3.5 shadow-md shadow-black/20">
            <div className="flex items-center gap-2 text-champagne-muted text-xs font-medium">
              <BookOpen className="w-4 h-4 text-flame" />
              <span>Active Classes</span>
            </div>
            <div className="text-base font-bold text-champagne-light mt-1">
              {studentMetrics.activeCount} Sections
            </div>
          </div>

          <div className="bg-maroon-dark/80 rounded-xl border border-garnet/30 p-3.5 shadow-md shadow-black/20">
            <div className="flex items-center gap-2 text-champagne-muted text-xs font-medium">
              <Award className="w-4 h-4 text-flame" />
              <span>Total Units</span>
            </div>
            <div className="text-base font-bold text-champagne-light mt-1">
              {studentMetrics.totalUnits} Units
            </div>
          </div>

          <div className="bg-maroon-dark/80 rounded-xl border border-garnet/30 p-3.5 shadow-md shadow-black/20">
            <div className="flex items-center gap-2 text-champagne-muted text-xs font-medium">
              <UserMinus className="w-4 h-4 text-flame" />
              <span>Dropped / Completed</span>
            </div>
            <div className="text-base font-bold text-champagne-light mt-1">
              {studentMetrics.droppedCount} / {studentMetrics.completedCount}
            </div>
          </div>
        </div>
      )}

      {/* 3. Success Banner */}
      {successMessage && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200 flex items-start justify-between gap-3 shadow-md shadow-black/20"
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
            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 p-1 rounded-lg transition-colors"
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4. Error Banner */}
      {(errorMessage || isError) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-200 flex items-start justify-between gap-3 shadow-md shadow-black/20"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-rose-800 dark:text-rose-300">Action Failed</span>
              <span>
                {errorMessage ||
                  (fetchError instanceof Error
                    ? fetchError.message
                    : 'Failed to load enrollment data.')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/40">
              Retry
            </Button>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-400 hover:text-rose-200 p-1 rounded-lg transition-colors"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 5. Filter Toolbar */}
      <div className="bg-canvas-surface rounded-xl border border-garnet/30 p-4 shadow-md shadow-black/20 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-56">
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

            <div className="w-44">
              <Select
                aria-label="Filter by Status"
                value={selectedStatus}
                onChange={handleStatusChange}
                className="text-xs py-1.5"
              >
                <option value="">All Statuses</option>
                <option value="ENROLLED">Enrolled</option>
                <option value="DROPPED">Dropped</option>
                <option value="COMPLETED">Completed</option>
              </Select>
            </div>

            {!isStudent && (
              <>
                <div className="w-56">
                  <Select
                    aria-label="Filter by Student"
                    value={selectedStudentId}
                    onChange={handleStudentChange}
                    className="text-xs py-1.5"
                  >
                    <option value="">All Students</option>
                    {studentsData?.data?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.studentNumber} - {s.lastName}, {s.firstName}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="w-60">
                  <Select
                    aria-label="Filter by Course Offering"
                    value={selectedOfferingId}
                    onChange={handleOfferingChange}
                    className="text-xs py-1.5"
                  >
                    <option value="">All Sections / Offerings</option>
                    {offeringsData?.data?.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.course?.code} - {o.section} ({o.course?.title})
                      </option>
                    ))}
                  </Select>
                </div>
              </>
            )}

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                className="text-xs text-champagne-muted hover:text-champagne-light hover:bg-maroon-dark/50"
              >
                Reset Filters
              </Button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-champagne-muted">
            <Filter className="w-3.5 h-3.5 text-flame" />
            <span>
              Total records:{' '}
              <strong className="text-champagne-light">
                {enrollmentsData?.meta?.total ?? 0}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* 6. Enrollments DataTable */}
      <DataTable<Enrollment>
        data={enrollmentsData?.data || []}
        columns={columns}
        isLoading={isLoading}
        loadingRowCount={5}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        keyExtractor={(item) => item.id}
        emptyMessage={
          isStudent
            ? 'No courses enrolled yet'
            : 'No enrollment records found'
        }
        emptyDescription={
          hasActiveFilters
            ? 'No enrollments match the selected term or status filter.'
            : isStudent
              ? 'You are not currently enrolled in any course sections. Click "Enroll in Course" to get started.'
              : 'No student enrollments have been created yet.'
        }
        emptyAction={
          hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Clear Filters
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsEnrollModalOpen(true)}
            >
              {isStudent ? 'Enroll in Course' : 'Enroll Student'}
            </Button>
          )
        }
        pagination={
          enrollmentsData?.meta
            ? {
                meta: enrollmentsData.meta,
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

      {/* 7. Enroll Modal */}
      <EnrollModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        onSuccess={() => {
          setSuccessMessage(
            isStudent
              ? 'Successfully registered for course offering!'
              : 'Student successfully enrolled into section!',
          );
        }}
      />

      {/* 8. Drop Course Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDropDialogOpen}
        onClose={() => {
          setIsDropDialogOpen(false);
          setEnrollmentToDrop(null);
        }}
        onConfirm={handleConfirmDrop}
        title="Drop Course Registration"
        type="destructive"
        confirmText="Yes, Drop Course"
        isLoading={updateEnrollmentMutation.isPending}
        message={
          <div>
            <p className="text-champagne/90">
              Are you sure you want to drop course{' '}
              <strong className="text-champagne-light font-bold">
                {enrollmentToDrop?.courseOffering?.course?.code} - Section{' '}
                {enrollmentToDrop?.courseOffering?.section}
              </strong>{' '}
              ({enrollmentToDrop?.courseOffering?.course?.title})?
            </p>
            <p className="mt-2 text-xs text-champagne-muted leading-relaxed">
              Dropping will update your status to{' '}
              <strong className="text-champagne font-semibold">DROPPED</strong> and release your
              reserved seat back to open registration.
            </p>
          </div>
        }
      />

      {/* 9. Delete Enrollment Confirmation Dialog (Admin / Registrar only) */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setEnrollmentToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Enrollment Record"
        type="destructive"
        confirmText="Permanently Delete"
        isLoading={deleteEnrollmentMutation.isPending}
        message={
          <div>
            <p className="text-champagne/90">
              Are you sure you want to permanently delete this enrollment record for{' '}
              <strong className="text-champagne-light font-bold">
                {enrollmentToDelete?.student?.lastName}, {enrollmentToDelete?.student?.firstName}
              </strong>{' '}
              in{' '}
              <strong className="text-champagne-light font-bold">
                {enrollmentToDelete?.courseOffering?.course?.code}
              </strong>
              ?
            </p>
            <p className="mt-2 text-xs text-champagne-muted leading-relaxed">
              This action permanently purges the registration. Records with submitted academic
              grades cannot be deleted.
            </p>
          </div>
        }
      />
    </div>
  );
};
