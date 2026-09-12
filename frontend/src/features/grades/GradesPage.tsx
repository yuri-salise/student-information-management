import { useState, useMemo, useEffect, type FC, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  FileText,
  CheckCircle2,
  AlertCircle,
  Calendar,
  RotateCcw,
  Filter,
  Clock,
  Edit,
  Plus,
  BookOpen,
  GraduationCap,
  X,
  Layers,
  Sparkles,
  LayoutGrid,
  List,
  Check,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, type ColumnDef } from '../../components/data/DataTable';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useGrades } from './useGrades';
import { GradeEntryModal, type GradeEntryEnrollmentTarget } from './GradeEntryModal';
import { useOfferings, useOffering } from '../offerings/useOfferings';
import { useTerms } from '../terms/useTerms';
import { useStudents } from '../students/useStudents';
import type { Grade, GradeQuery } from '../../types';
import { resolveGradeStatus } from '../../types';

export const GradesPage: FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const isInstructor = user?.role === 'INSTRUCTOR';
  const isAdminOrRegistrar = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';

  // Active view tab for instructors and admin
  // 'roster' (Class Section Grading Sheet) | 'directory' (All Grades Directory)
  const [activeTab, setActiveTab] = useState<'roster' | 'directory'>(
    isInstructor ? 'roster' : 'directory',
  );

  // Student view mode: 'terms' (Grouped by Semester) | 'table' (Flat Directory)
  const [studentViewMode, setStudentViewMode] = useState<'terms' | 'table'>('terms');

  // Filters State
  const [selectedTermId, setSelectedTermId] = useState<string>('');
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  // Pagination & Sorting State for Directory
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [sortBy, setSortBy] = useState<string>('submittedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modal & Dialogs State
  const [isGradeModalOpen, setIsGradeModalOpen] = useState<boolean>(false);
  const [modalTargetEnrollment, setModalTargetEnrollment] =
    useState<GradeEntryEnrollmentTarget | null>(null);
  const [modalTargetGrade, setModalTargetGrade] = useState<Grade | null>(null);

  // Notifications
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Master Data Queries
  const { data: termsData } = useTerms();
  const { data: studentsData } = useStudents({
    limit: 100,
    status: 'ACTIVE',
  });

  // Query offerings (instructors see only their assigned offerings; admins see all)
  const { data: offeringsData, isLoading: isLoadingOfferings } = useOfferings({
    limit: 100,
    instructorId: isInstructor ? user?.id : undefined,
    termId: selectedTermId || undefined,
  });

  // Auto-select first offering if in instructor roster view
  useEffect(() => {
    if (offeringsData?.data && offeringsData.data.length > 0 && !selectedOfferingId) {
      setSelectedOfferingId(offeringsData.data[0].id);
    }
  }, [offeringsData, selectedOfferingId]);

  // Query single offering detail for the Roster Grading Sheet view
  const {
    data: selectedOfferingDetail,
    isLoading: isLoadingOfferingDetail,
    refetch: refetchOfferingDetail,
  } = useOffering(selectedOfferingId || null);

  // Query for Grades Directory
  const gradesQueryParams: GradeQuery = useMemo(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      termId: selectedTermId || undefined,
      courseOfferingId: selectedOfferingId || undefined,
      studentId: isStudent ? user?.student?.id : selectedStudentId || undefined,
    }),
    [
      page,
      limit,
      sortBy,
      sortOrder,
      selectedTermId,
      selectedOfferingId,
      isStudent,
      user?.student?.id,
      selectedStudentId,
    ],
  );

  const {
    data: gradesData,
    isLoading: isLoadingGrades,
    isError: isGradesError,
    error: gradesError,
    refetch: refetchGrades,
  } = useGrades(gradesQueryParams);

  // Dedicated query for student all-grades metrics (limit: 100) to ensure accurate cumulative calculation
  const { data: allStudentGradesData } = useGrades(
    isStudent && user?.student?.id
      ? {
          limit: 100,
          studentId: user.student.id,
        }
      : { limit: 1 },
  );

  // Handlers for modal opening
  const handleOpenGradeForEnrollment = (enrollment: GradeEntryEnrollmentTarget) => {
    setModalTargetEnrollment(enrollment);
    setModalTargetGrade(null);
    setIsGradeModalOpen(true);
  };

  const handleOpenGradeForEdit = (gradeItem: Grade) => {
    setModalTargetGrade(gradeItem);
    setModalTargetEnrollment(null);
    setIsGradeModalOpen(true);
  };

  const handleModalSuccess = (msg: string) => {
    setSuccessMessage(msg);
    refetchOfferingDetail();
    refetchGrades();
  };

  const handleResetFilters = () => {
    setSelectedTermId('');
    setSelectedOfferingId('');
    setSelectedStudentId('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    selectedTermId || (!isInstructor && selectedOfferingId) || selectedStudentId,
  );

  // Student Summary Metrics
  const studentMetrics = useMemo(() => {
    if (!isStudent || !allStudentGradesData?.data) return null;
    const list = allStudentGradesData.data;
    const totalUnits = list.reduce(
      (sum, g) => sum + (g.enrollment?.courseOffering?.course?.credits || 0),
      0,
    );
    const passedCount = list.filter(
      (g) => resolveGradeStatus(g.remarks, g.numericGrade) === 'PASSED',
    ).length;
    const gradeSum = list.reduce(
      (sum, g) =>
        sum + g.numericGrade * (g.enrollment?.courseOffering?.course?.credits || 1),
      0,
    );
    const unitsForGpa = list.reduce(
      (sum, g) => sum + (g.enrollment?.courseOffering?.course?.credits || 1),
      0,
    );
    const averageGrade = unitsForGpa > 0 ? (gradeSum / unitsForGpa).toFixed(2) : 'N/A';

    const numAvg = parseFloat(averageGrade);
    const honorsLabel =
      !isNaN(numAvg) && numAvg <= 1.45
        ? "Dean's List (First Honors)"
        : !isNaN(numAvg) && numAvg <= 1.75
        ? "Dean's List (Second Honors)"
        : 'Good Academic Standing';

    return {
      totalGrades: list.length,
      passedCount,
      totalUnits,
      averageGrade,
      honorsLabel,
      passRate: list.length > 0 ? Math.round((passedCount / list.length) * 100) : 0,
    };
  }, [isStudent, allStudentGradesData]);

  // Group student grades by academic term
  const studentGradesByTerm = useMemo(() => {
    if (!isStudent || !allStudentGradesData?.data) return [];
    const map: Record<
      string,
      { termId: string; termName: string; termCode: string; academicYear?: string; grades: Grade[] }
    > = {};

    for (const g of allStudentGradesData.data) {
      const term = g.enrollment?.courseOffering?.term;
      const termId = term?.id || 'unassigned';
      if (!map[termId]) {
        map[termId] = {
          termId,
          termName: term?.name || 'Academic Term',
          termCode: term?.code || 'TERM',
          academicYear: term?.academicYear,
          grades: [],
        };
      }
      map[termId].grades.push(g);
    }

    return Object.values(map).map((group) => {
      const units = group.grades.reduce(
        (sum, g) => sum + (g.enrollment?.courseOffering?.course?.credits || 0),
        0,
      );
      const gradeSum = group.grades.reduce(
        (sum, g) =>
          sum + g.numericGrade * (g.enrollment?.courseOffering?.course?.credits || 1),
        0,
      );
      const unitsForGpa = group.grades.reduce(
        (sum, g) => sum + (g.enrollment?.courseOffering?.course?.credits || 1),
        0,
      );
      const termGpa = unitsForGpa > 0 ? (gradeSum / unitsForGpa).toFixed(2) : 'N/A';

      return {
        ...group,
        totalCredits: units,
        termGpa,
      };
    });
  }, [isStudent, allStudentGradesData]);

  // Instructor Roster Metrics
  const rosterMetrics = useMemo(() => {
    if (!selectedOfferingDetail?.enrollments) return null;
    const enrollments = selectedOfferingDetail.enrollments.filter(
      (e) => e.status !== 'DROPPED',
    );
    const graded = enrollments.filter((e) => Boolean(e.grade));
    const pending = enrollments.length - graded.length;
    const sum = graded.reduce((acc, e) => acc + (e.grade?.numericGrade || 0), 0);
    const avg = graded.length > 0 ? (sum / graded.length).toFixed(2) : null;
    const percentGraded =
      enrollments.length > 0 ? Math.round((graded.length / enrollments.length) * 100) : 0;

    return {
      totalEnrolled: enrollments.length,
      gradedCount: graded.length,
      pendingCount: pending,
      classAverage: avg,
      percentGraded,
    };
  }, [selectedOfferingDetail]);

  // Directory Columns
  const directoryColumns: ColumnDef<Grade>[] = useMemo(() => {
    const cols: ColumnDef<Grade>[] = [];

    // Unified Student column (shown if not in student view)
    if (!isStudent) {
      cols.push({
        id: 'student',
        header: 'Student Profile',
        sortable: false,
        width: '260px',
        cell: (item) => {
          const student = item.enrollment?.student;
          const initials = student
            ? `${student.firstName[0] || ''}${student.lastName[0] || ''}`
            : 'U';
          return (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-garnet to-flame text-white border border-flame/30 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-champagne-light text-xs truncate">
                  {student ? `${student.lastName}, ${student.firstName}` : 'Unknown Student'}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-[11px] text-flame-light font-bold">
                    {student?.studentNumber || 'N/A'}
                  </span>
                  {student?.email && (
                    <span className="text-[10px] text-champagne-muted truncate max-w-[130px]">
                      {student.email}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        },
      });
    }

    // Course Offering Details
    cols.push(
      {
        id: 'course',
        header: 'Course Subject & Section',
        sortable: false,
        cell: (item) => {
          const course = item.enrollment?.courseOffering?.course;
          const offering = item.enrollment?.courseOffering;
          return (
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-champagne-light text-xs bg-canvas-root px-2 py-0.5 rounded border border-garnet/40">
                  {course?.code} - {offering?.section}
                </span>
                {course?.credits && (
                  <span className="text-[11px] text-champagne-muted">
                    {course.credits} {course.credits === 1 ? 'unit' : 'units'}
                  </span>
                )}
              </div>
              <span className="text-xs text-champagne font-medium truncate mt-1">
                {course?.title || 'Unknown Course'}
              </span>
              {offering?.term && (
                <span className="text-[10px] text-champagne-muted flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3 h-3 text-flame" />
                  <span>{offering.term.code}</span>
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: 'numericGrade',
        header: 'Final Grade',
        accessorKey: 'numericGrade',
        sortable: true,
        sortKey: 'numericGrade',
        align: 'center',
        width: '130px',
        cell: (item) => (
          <span className="inline-flex items-center gap-1 font-mono font-bold text-sm px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 tabular-nums">
            {item.numericGrade.toFixed(2)}
          </span>
        ),
      },
      {
        id: 'letterGrade',
        header: 'Letter / Remarks',
        sortable: false,
        align: 'center',
        width: '150px',
        cell: (item) => (
          <div className="flex flex-col items-center gap-1">
            <span className="font-mono font-bold text-xs text-champagne-light">
              {item.letterGrade || '—'}
            </span>
            <StatusBadge
              status={resolveGradeStatus(item.remarks, item.numericGrade)}
              size="sm"
            />
          </div>
        ),
      },
      {
        id: 'submittedAt',
        header: 'Date Recorded',
        accessorKey: 'submittedAt',
        sortable: true,
        sortKey: 'submittedAt',
        width: '130px',
        cell: (item) => (
          <div className="text-xs text-champagne-muted tabular-nums">
            {new Date(item.submittedAt).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </div>
        ),
      },
    );

    // Action column for faculty and admin
    if (!isStudent) {
      cols.push({
        id: 'actions',
        header: 'Actions',
        align: 'right',
        width: '120px',
        cell: (item) => (
          <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenGradeForEdit(item)}
              title="Edit submitted grade"
              className="text-xs px-2.5 py-1 text-champagne-light border-garnet/50 hover:bg-garnet/30 active:scale-95 transition-transform"
            >
              <Edit className="w-3.5 h-3.5 mr-1" />
              <span>Edit</span>
            </Button>
          </div>
        ),
      });
    }

    return cols;
  }, [isStudent, isInstructor]);

  return (
    <div className="space-y-6 pb-12 animate-fade-in relative">
      {/* Ambient background glow accents */}
      <div
        className="absolute -top-12 right-0 w-80 h-80 bg-garnet/10 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-garnet to-flame flex items-center justify-center text-white shadow-md shadow-maroon/60 border border-flame/30">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-champagne-light">
              {isStudent
                ? 'My Academic Grades'
                : isInstructor
                ? 'Faculty Grading Portal'
                : 'Grades & Academic Evaluations'}
            </h1>
            <p className="text-xs text-champagne-muted mt-0.5">
              {isStudent
                ? 'Official course completion records, numeric grades, and earned academic credits.'
                : isInstructor
                ? 'Submit, modify, and finalize official grades for students enrolled in your course sections.'
                : 'Institutional grade management, course rosters, and official performance records.'}
            </p>
          </div>
        </div>

        {/* Header Action: View Academic Record */}
        <div className="flex items-center gap-2.5">
          {(isStudent || isAdminOrRegistrar || isInstructor) && (
            <Button
              variant="outline"
              size="md"
              leftIcon={<FileText className="w-4 h-4 text-flame" />}
              onClick={() => navigate('/academic-record')}
              className="border-garnet/50 text-champagne hover:bg-garnet/30 active:scale-95 transition-transform"
            >
              Official Transcript
            </Button>
          )}
        </div>
      </div>

      {/* 2. Success Banner */}
      {successMessage && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 flex items-start justify-between gap-3 shadow-md shadow-black/20 animate-scale-in"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-emerald-300">Operation Successful</span>
              <span>{successMessage}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-400 hover:text-emerald-200 p-1 cursor-pointer rounded-lg transition-colors"
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. Error Banner */}
      {(errorMessage || isGradesError) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 flex items-start justify-between gap-3 shadow-md shadow-black/20 animate-scale-in"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-rose-300">Action Failed</span>
              <span>
                {errorMessage ||
                  (gradesError instanceof Error ? gradesError.message : 'Failed to load grade records.')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchGrades()}
              className="border-rose-500/40 text-rose-200 hover:bg-rose-900/40"
            >
              Retry
            </Button>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-400 hover:text-rose-200 p-1 cursor-pointer rounded-lg transition-colors"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. STUDENT VIEW: Executive Performance Banner & View Switcher             */}
      {/* ========================================================================= */}
      {isStudent && studentMetrics && (
        <div className="space-y-4">
          {/* Executive Performance Hero Bento Card */}
          <div className="bg-canvas-surface rounded-2xl border border-garnet/40 p-5 shadow-xl relative overflow-hidden card-hover">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              {/* Left: Overall GPA Highlight with radial badge */}
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-garnet via-maroon to-maroon-dark border-2 border-flame/40 flex flex-col items-center justify-center text-white shadow-lg shadow-maroon/60 shrink-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    GPA
                  </span>
                  <span className="text-2xl font-bold font-mono tracking-tight tabular-nums text-white">
                    {studentMetrics.averageGrade}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-flame/20 text-flame-light border border-flame/40 flex items-center gap-1 shadow-2xs">
                      <Sparkles className="w-3.5 h-3.5 text-flame" />
                      {studentMetrics.honorsLabel}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-champagne-light mt-1">
                    {user?.student?.firstName} {user?.student?.lastName}
                  </h3>
                  <p className="text-xs text-champagne-muted font-mono mt-0.5">
                    ID: {user?.student?.studentNumber || 'N/A'} • Year {user?.student?.yearLevel || '—'}
                  </p>
                </div>
              </div>

              {/* Right: Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full lg:w-auto">
                <div className="px-4 py-3 rounded-xl bg-maroon-dark/60 border border-garnet/30">
                  <div className="flex items-center gap-1.5 text-xs text-champagne-muted font-medium">
                    <BookOpen className="w-3.5 h-3.5 text-flame" />
                    <span>Total Units</span>
                  </div>
                  <div className="text-lg font-bold text-champagne-light mt-1 tabular-nums">
                    {studentMetrics.totalUnits}{' '}
                    <span className="text-xs text-champagne-muted font-normal">Units</span>
                  </div>
                </div>

                <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Passed</span>
                  </div>
                  <div className="text-lg font-bold text-emerald-900 dark:text-emerald-200 mt-1 tabular-nums">
                    {studentMetrics.passedCount}{' '}
                    <span className="text-xs text-emerald-700 dark:text-emerald-300/70 font-normal">
                      of {studentMetrics.totalGrades}
                    </span>
                  </div>
                </div>

                <div className="px-4 py-3 rounded-xl bg-flame/10 border border-flame/30 col-span-2 sm:col-span-1">
                  <div className="flex items-center gap-1.5 text-xs text-flame-light font-medium">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Pass Rate</span>
                  </div>
                  <div className="text-lg font-bold text-champagne-light mt-1 tabular-nums">
                    {studentMetrics.passRate}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Student View Switcher: Semester Groups vs Flat Directory */}
          <div className="flex items-center justify-between border-b border-garnet/30 pb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStudentViewMode('terms')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  studentViewMode === 'terms'
                    ? 'bg-garnet text-white shadow-md border border-flame/30'
                    : 'text-champagne-muted hover:text-champagne-light hover:bg-maroon-dark/50'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grouped by Academic Term</span>
              </button>

              <button
                type="button"
                onClick={() => setStudentViewMode('table')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  studentViewMode === 'table'
                    ? 'bg-garnet text-white shadow-md border border-flame/30'
                    : 'text-champagne-muted hover:text-champagne-light hover:bg-maroon-dark/50'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>All Grades Directory</span>
              </button>
            </div>
            <span className="text-xs text-champagne-muted hidden sm:inline">
              {studentGradesByTerm.length} Academic Term{studentGradesByTerm.length === 1 ? '' : 's'} on record
            </span>
          </div>

          {/* Student View Mode: Grouped by Academic Term Cards */}
          {studentViewMode === 'terms' && (
            <div className="space-y-4">
              {studentGradesByTerm.length === 0 ? (
                <div className="bg-canvas-surface rounded-xl border border-dashed border-garnet/40 p-10 text-center">
                  <GraduationCap className="w-8 h-8 text-flame/70 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-champagne-light">No finalized grades yet</p>
                  <p className="text-xs text-champagne-muted mt-1">
                    Your official course grades will be listed here once recorded by your instructors.
                  </p>
                </div>
              ) : (
                studentGradesByTerm.map((termGroup) => (
                  <div
                    key={termGroup.termId}
                    className="bg-canvas-surface rounded-xl border border-garnet/30 shadow-md overflow-hidden card-hover"
                  >
                    {/* Term Header */}
                    <div className="px-5 py-3.5 bg-maroon-dark/80 border-b border-garnet/30 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-flame/20 border border-flame/40 flex items-center justify-center text-flame">
                          <Calendar className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-champagne-light">
                            {termGroup.termName}
                          </h4>
                          <span className="text-[11px] text-champagne-muted font-mono">
                            {termGroup.termCode} {termGroup.academicYear ? `• ${termGroup.academicYear}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <div className="px-2.5 py-1 rounded-md bg-canvas-root border border-garnet/40">
                          <span className="text-champagne-muted mr-1.5">Term GPA:</span>
                          <span className="font-mono font-bold text-champagne-light tabular-nums">
                            {termGroup.termGpa}
                          </span>
                        </div>
                        <div className="px-2.5 py-1 rounded-md bg-canvas-root border border-garnet/40">
                          <span className="text-champagne-muted mr-1.5">Credits:</span>
                          <span className="font-bold text-champagne-light tabular-nums">
                            {termGroup.totalCredits} Units
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Term Subject Rows */}
                    <div className="divide-y divide-maroon/30">
                      {termGroup.grades.map((gradeItem) => {
                        const course = gradeItem.enrollment?.courseOffering?.course;
                        const offering = gradeItem.enrollment?.courseOffering;
                        const status = resolveGradeStatus(gradeItem.remarks, gradeItem.numericGrade);

                        return (
                          <div
                            key={gradeItem.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-maroon-dark/30 transition-colors"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span className="font-mono font-bold text-xs bg-canvas-root px-2 py-0.5 rounded border border-garnet/40 text-champagne-light shrink-0 mt-0.5">
                                {course?.code || 'N/A'}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-champagne-light truncate">
                                  {course?.title || 'Unknown Subject'}
                                </div>
                                <div className="text-[11px] text-champagne-muted mt-0.5">
                                  Section {offering?.section || '—'} • {course?.credits || 0} Units
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                              <span className="inline-flex items-center gap-1 font-mono font-bold text-sm px-2.5 py-0.5 rounded-md bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 tabular-nums">
                                {gradeItem.numericGrade.toFixed(2)}
                              </span>
                              {gradeItem.letterGrade && (
                                <span className="text-xs font-mono font-bold text-champagne-light">
                                  {gradeItem.letterGrade}
                                </span>
                              )}
                              <StatusBadge status={status} size="sm" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. FACULTY & ADMIN: Class Section Grading Sheet                           */}
      {/* ========================================================================= */}
      {!isStudent && (
        <div className="space-y-5">
          {/* Tab Switcher: Class Section Roster vs Directory */}
          <div className="flex items-center gap-2 border-b border-garnet/30 pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('roster')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'roster'
                  ? 'bg-garnet text-white shadow-md shadow-black/20 border border-flame/30'
                  : 'text-champagne-muted hover:text-champagne-light hover:bg-maroon-dark/50'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Class Section Grading Sheet</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('directory')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'directory'
                  ? 'bg-garnet text-white shadow-md shadow-black/20 border border-flame/30'
                  : 'text-champagne-muted hover:text-champagne-light hover:bg-maroon-dark/50'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>{isInstructor ? 'My Submitted Grades' : 'All Institutional Grades'}</span>
            </button>
          </div>

          {/* Section Grading Sheet View */}
          {activeTab === 'roster' && (
            <div className="space-y-5">
              {/* Section Bento Control Center */}
              <div className="bg-canvas-surface rounded-2xl border border-garnet/30 p-5 shadow-lg space-y-4">
                {/* Offering Dropdown Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1 max-w-xl">
                    <label className="block text-xs font-bold uppercase tracking-wider text-champagne-muted mb-1.5">
                      Select Course Offering Section
                    </label>
                    {isLoadingOfferings ? (
                      <div className="text-xs text-champagne-muted/70 py-1 animate-pulse">
                        Loading assigned course offerings...
                      </div>
                    ) : !offeringsData?.data || offeringsData.data.length === 0 ? (
                      <div className="text-xs text-amber-300 bg-amber-950/40 p-2.5 rounded-lg border border-amber-500/40">
                        {isInstructor
                          ? 'No course offerings are currently assigned to your instructor account.'
                          : 'No course offerings found in the system.'}
                      </div>
                    ) : (
                      <Select
                        value={selectedOfferingId}
                        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                          setSelectedOfferingId(e.target.value)
                        }
                        className="text-xs py-2 font-medium"
                        aria-label="Select Course Offering Section"
                      >
                        {offeringsData.data.map((off) => (
                          <option key={off.id} value={off.id}>
                            {off.course?.code} — Section {off.section} ({off.course?.title}) •{' '}
                            {off.term?.code}
                          </option>
                        ))}
                      </Select>
                    )}
                  </div>

                  {/* Section Badges / Metadata */}
                  {selectedOfferingDetail && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
                      <span className="px-2.5 py-1 rounded-lg bg-canvas-root text-champagne-light text-xs font-bold border border-garnet/40 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-flame" />
                        {selectedOfferingDetail.course?.credits} Units
                      </span>
                      {selectedOfferingDetail.schedule && (
                        <span className="px-2.5 py-1 rounded-lg bg-canvas-root text-champagne text-xs font-medium border border-garnet/40 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-flame" />
                          {selectedOfferingDetail.schedule}
                        </span>
                      )}
                      {selectedOfferingDetail.term && (
                        <span className="px-2.5 py-1 rounded-lg bg-canvas-root text-champagne text-xs font-medium border border-garnet/40 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-flame" />
                          {selectedOfferingDetail.term.code}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Animated Grading Progress Bar & KPI Cards */}
                {rosterMetrics && (
                  <div className="pt-3 border-t border-garnet/20 space-y-3">
                    {/* Progress Bar Header */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-champagne-light flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Grading Completion Progress
                      </span>
                      <span className="font-mono text-champagne-muted tabular-nums">
                        {rosterMetrics.gradedCount} of {rosterMetrics.totalEnrolled} Graded (
                        <strong className="text-emerald-300 font-bold">
                          {rosterMetrics.percentGraded}%
                        </strong>
                        )
                      </span>
                    </div>

                    {/* Progress Track */}
                    <div className="w-full h-2.5 bg-canvas-root rounded-full overflow-hidden border border-garnet/30 flex">
                      <div
                        className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-full transition-all duration-700 ease-out"
                        style={{ width: `${rosterMetrics.percentGraded}%` }}
                      />
                      {rosterMetrics.pendingCount > 0 && (
                        <div
                          className="bg-amber-500/50 h-full transition-all duration-700 ease-out"
                          style={{
                            width: `${Math.round(
                              (rosterMetrics.pendingCount / rosterMetrics.totalEnrolled) * 100,
                            )}%`,
                          }}
                        />
                      )}
                    </div>

                    {/* 4 Bento KPI Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                      <div className="p-3 rounded-xl bg-maroon-dark/60 border border-garnet/40 card-hover">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-champagne-muted flex items-center gap-1">
                          <GraduationCap className="w-3 h-3 text-flame" />
                          Total Enrolled
                        </div>
                        <div className="text-base font-bold text-champagne-light mt-1 tabular-nums">
                          {rosterMetrics.totalEnrolled}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40 card-hover">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          Graded
                        </div>
                        <div className="text-base font-bold text-emerald-900 dark:text-emerald-200 mt-1 tabular-nums">
                          {rosterMetrics.gradedCount}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 card-hover">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          Pending Grades
                        </div>
                        <div className="text-base font-bold text-amber-900 dark:text-amber-200 mt-1 tabular-nums">
                          {rosterMetrics.pendingCount}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-rose-50 dark:bg-garnet/30 border border-rose-200 dark:border-flame/40 card-hover">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800 dark:text-flame flex items-center gap-1">
                          <Award className="w-3 h-3 text-rose-600 dark:text-flame" />
                          Class Average
                        </div>
                        <div className="text-base font-bold text-rose-900 dark:text-champagne-light font-mono mt-1 tabular-nums">
                          {rosterMetrics.classAverage || '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section Student Roster Grading Table */}
              {isLoadingOfferingDetail ? (
                <div className="bg-canvas-surface rounded-xl border border-garnet/30 p-12 text-center text-xs text-champagne-muted animate-pulse">
                  Loading class section roster and grade statuses...
                </div>
              ) : !selectedOfferingDetail ? (
                <div className="bg-canvas-surface rounded-xl border border-garnet/30 p-8 text-center text-xs text-champagne-muted">
                  Please select a course offering above to view its student roster.
                </div>
              ) : !selectedOfferingDetail.enrollments ||
                selectedOfferingDetail.enrollments.length === 0 ? (
                <div className="bg-canvas-surface rounded-xl border border-dashed border-garnet/40 p-10 text-center">
                  <GraduationCap className="w-8 h-8 text-flame/70 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-champagne-light">No students enrolled</p>
                  <p className="text-xs text-champagne-muted mt-1">
                    There are no students registered for section {selectedOfferingDetail.section}.
                  </p>
                </div>
              ) : (
                <div className="bg-canvas-surface rounded-xl border border-garnet/30 shadow-md overflow-hidden">
                  <div className="px-5 py-3 bg-maroon-dark/80 border-b border-garnet/30 flex items-center justify-between">
                    <span className="text-xs font-bold text-champagne-light uppercase tracking-wider">
                      Enrolled Students ({selectedOfferingDetail.enrollments.length})
                    </span>
                    <span className="text-xs text-champagne-muted hidden sm:inline">
                      Click <strong className="text-champagne-light">Enter Grade</strong> to submit, or{' '}
                      <strong className="text-champagne-light">Edit</strong> to modify.
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-maroon-dark/60 border-b border-garnet/30 font-semibold text-champagne-muted uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-3 w-10">#</th>
                          <th className="px-4 py-3">Student Profile</th>
                          <th className="px-4 py-3 text-center">Year Level</th>
                          <th className="px-4 py-3 text-center">Status</th>
                          <th className="px-4 py-3 text-center">Final Grade</th>
                          <th className="px-4 py-3 text-center">Remarks</th>
                          <th className="px-4 py-3 text-right">Grading Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-garnet/20 bg-transparent">
                        {selectedOfferingDetail.enrollments.map((enr, idx) => {
                          const student = enr.student;
                          const hasGrade = Boolean(enr.grade);
                          const isDropped = enr.status === 'DROPPED';
                          const initials = student
                            ? `${student.firstName[0] || ''}${student.lastName[0] || ''}`
                            : 'U';

                          return (
                            <tr
                              key={enr.id}
                              className={`hover:bg-maroon-dark/40 transition-colors ${
                                isDropped ? 'bg-canvas-root/40 opacity-60' : ''
                              }`}
                            >
                              <td className="px-4 py-3.5 text-champagne-muted/60 font-mono text-[11px] tabular-nums">
                                {idx + 1}
                              </td>

                              {/* Unified Student Profile Cell (De-cluttering ID, Name, Email) */}
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-garnet to-flame text-white border border-flame/30 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-champagne-light text-xs">
                                      {student ? `${student.lastName}, ${student.firstName}` : 'Unknown'}
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="font-mono text-[11px] text-flame-light font-bold">
                                        {student?.studentNumber || 'N/A'}
                                      </span>
                                      {student?.email && (
                                        <span className="text-[10px] text-champagne-muted truncate max-w-[150px]">
                                          {student.email}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-3.5 text-center">
                                {student?.yearLevel ? (
                                  <span className="px-2 py-0.5 rounded-full bg-canvas-root text-champagne-light text-[11px] font-medium border border-garnet/30">
                                    Year {student.yearLevel}
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </td>

                              <td className="px-4 py-3.5 text-center">
                                <StatusBadge status={enr.status} size="sm" />
                              </td>

                              <td className="px-4 py-3.5 text-center">
                                {hasGrade ? (
                                  <span className="inline-flex items-center gap-1 font-mono font-bold text-xs bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 px-2.5 py-0.5 rounded-md tabular-nums">
                                    {enr.grade?.numericGrade.toFixed(2)}{' '}
                                    {enr.grade?.letterGrade ? `(${enr.grade.letterGrade})` : ''}
                                  </span>
                                ) : (
                                  <span className="text-champagne-muted/50 italic">Not Graded</span>
                                )}
                              </td>

                              <td className="px-4 py-3.5 text-center">
                                {hasGrade && enr.grade?.remarks ? (
                                  <StatusBadge
                                    status={resolveGradeStatus(enr.grade.remarks, enr.grade.numericGrade)}
                                    size="sm"
                                  />
                                ) : (
                                  <span className="text-champagne-muted/50">—</span>
                                )}
                              </td>

                              <td className="px-4 py-3.5 text-right">
                                {isDropped ? (
                                  <span className="text-[11px] text-champagne-muted/50 italic">
                                    Dropped
                                  </span>
                                ) : hasGrade ? (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      handleOpenGradeForEnrollment({
                                        ...enr,
                                        courseOffering: selectedOfferingDetail,
                                      });
                                    }}
                                    className="text-xs px-2.5 py-1 text-champagne-light border-garnet/50 hover:bg-garnet/30 active:scale-95 transition-transform"
                                  >
                                    <Edit className="w-3.5 h-3.5 mr-1" />
                                    <span>Edit</span>
                                  </Button>
                                ) : (
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => {
                                      handleOpenGradeForEnrollment({
                                        ...enr,
                                        courseOffering: selectedOfferingDetail,
                                      });
                                    }}
                                    className="text-xs px-2.5 py-1 active:scale-95 transition-transform"
                                  >
                                    <Plus className="w-3.5 h-3.5 mr-1" />
                                    <span>Enter Grade</span>
                                  </Button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. ALL GRADES DIRECTORY TABLE (When in directory tab or student flat view) */}
      {/* ========================================================================= */}
      {(!isStudent && activeTab === 'directory') || (isStudent && studentViewMode === 'table') ? (
        <div className="space-y-4">
          {/* Filters Toolbar */}
          <div className="bg-canvas-surface rounded-xl border border-garnet/30 p-4 shadow-md space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Term Filter */}
                <div className="w-56">
                  <Select
                    aria-label="Filter by Academic Term"
                    value={selectedTermId}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                      setSelectedTermId(e.target.value);
                      setPage(1);
                    }}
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

                {/* Offering Filter (for Admin / Registrar / Instructor) */}
                {!isStudent && (
                  <div className="w-64">
                    <Select
                      aria-label="Filter by Course Offering"
                      value={selectedOfferingId}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                        setSelectedOfferingId(e.target.value);
                        setPage(1);
                      }}
                      className="text-xs py-1.5"
                    >
                      <option value="">All Course Offerings</option>
                      {offeringsData?.data?.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.course?.code} - {o.section} ({o.course?.title})
                        </option>
                      ))}
                    </Select>
                  </div>
                )}

                {/* Student Filter (for Admin / Registrar) */}
                {isAdminOrRegistrar && (
                  <div className="w-60">
                    <Select
                      aria-label="Filter by Student"
                      value={selectedStudentId}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                        setSelectedStudentId(e.target.value);
                        setPage(1);
                      }}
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
                  <strong className="text-champagne-light tabular-nums">
                    {gradesData?.meta?.total ?? 0}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Grades Directory DataTable */}
          <DataTable<Grade>
            data={gradesData?.data || []}
            columns={directoryColumns}
            isLoading={isLoadingGrades}
            loadingRowCount={5}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={(key, ord) => {
              setSortBy(key);
              setSortOrder(ord);
            }}
            keyExtractor={(item) => item.id}
            emptyMessage={
              isStudent ? 'No academic grades recorded yet' : 'No submitted grade records found'
            }
            emptyDescription={
              hasActiveFilters
                ? 'No grades match your selected term or offering filter criteria.'
                : isStudent
                ? 'You do not have any finalized course grades yet. Grades will appear once submitted by your course instructors.'
                : 'No student grade submissions have been recorded yet.'
            }
            emptyAction={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Clear Filters
                </Button>
              ) : undefined
            }
            pagination={
              gradesData?.meta
                ? {
                    meta: gradesData.meta,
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
        </div>
      ) : null}

      {/* 7. Grade Entry / Edit Modal */}
      <GradeEntryModal
        isOpen={isGradeModalOpen}
        onClose={() => {
          setIsGradeModalOpen(false);
          setModalTargetEnrollment(null);
          setModalTargetGrade(null);
        }}
        onSuccess={handleModalSuccess}
        enrollment={modalTargetEnrollment}
        grade={modalTargetGrade}
      />
    </div>
  );
};
