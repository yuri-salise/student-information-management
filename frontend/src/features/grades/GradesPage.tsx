import { useState, useMemo, useEffect, type FC, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  FileText,
  CheckCircle2,
  AlertCircle,
  Calendar,
  UserCheck,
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

export const GradesPage: FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const isInstructor = user?.role === 'INSTRUCTOR';
  const isAdminOrRegistrar = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';

  // Active view tab for instructors and admin
  // 'roster' (Class Grading Sheet) | 'directory' (All Grades Directory)
  const [activeTab, setActiveTab] = useState<'roster' | 'directory'>(
    isInstructor ? 'roster' : 'directory',
  );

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

  // Student Summary Metrics (calculated across all completed student grades)
  const studentMetrics = useMemo(() => {
    if (!isStudent || !allStudentGradesData?.data) return null;
    const list = allStudentGradesData.data;
    const totalUnits = list.reduce(
      (sum, g) => sum + (g.enrollment?.courseOffering?.course?.credits || 0),
      0,
    );
    const passedCount = list.filter((g) => g.remarks === 'Passed').length;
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

    return {
      totalGrades: list.length,
      passedCount,
      totalUnits,
      averageGrade,
    };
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

    return {
      totalEnrolled: enrollments.length,
      gradedCount: graded.length,
      pendingCount: pending,
      classAverage: avg,
    };
  }, [selectedOfferingDetail]);

  // Directory Columns
  const directoryColumns: ColumnDef<Grade>[] = useMemo(() => {
    const cols: ColumnDef<Grade>[] = [];

    // Student column (shown if not in student view)
    if (!isStudent) {
      cols.push({
        id: 'student',
        header: 'Student',
        sortable: false,
        width: '220px',
        cell: (item) => {
          const student = item.enrollment?.student;
          return (
            <div className="flex flex-col min-w-0">
              <span className="font-mono font-bold text-slate-900 text-xs">
                {student?.studentNumber || 'N/A'}
              </span>
              <span className="font-semibold text-slate-800 text-xs mt-0.5 truncate">
                {student ? `${student.lastName}, ${student.firstName}` : 'Unknown Student'}
              </span>
              {student?.email && (
                <span className="text-[11px] text-slate-500 truncate">{student.email}</span>
              )}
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
                <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {course?.code} - {offering?.section}
                </span>
                {course?.credits && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                    {course.credits} Units
                  </span>
                )}
              </div>
              <span className="text-xs font-semibold text-slate-800 mt-1 line-clamp-1">
                {course?.title}
              </span>
            </div>
          );
        },
      },
      {
        id: 'term',
        header: 'Academic Term',
        sortable: false,
        width: '160px',
        cell: (item) => (
          <div className="flex items-center gap-1.5 text-xs text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {item.enrollment?.courseOffering?.term?.code || 'N/A'}
            </span>
          </div>
        ),
      },
    );

    // Instructor column (for student / admin view)
    if (!isInstructor) {
      cols.push({
        id: 'instructor',
        header: 'Instructor',
        sortable: false,
        width: '180px',
        cell: (item) => (
          <div className="flex items-center gap-1.5 text-xs text-slate-700">
            <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {item.submittedBy
                ? `${item.submittedBy.firstName} ${item.submittedBy.lastName}`
                : item.enrollment?.courseOffering?.instructor
                ? `${item.enrollment.courseOffering.instructor.firstName} ${item.enrollment.courseOffering.instructor.lastName}`
                : 'Faculty Member'}
            </span>
          </div>
        ),
      });
    }

    // Grade Details
    cols.push(
      {
        id: 'numericGrade',
        header: 'Numeric Grade',
        accessorKey: 'numericGrade',
        sortable: true,
        sortKey: 'numericGrade',
        align: 'center',
        width: '130px',
        cell: (item) => (
          <span className="inline-flex items-center gap-1 font-mono font-bold text-sm px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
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
            <span className="font-mono font-bold text-xs text-slate-800">
              {item.letterGrade || '—'}
            </span>
            <StatusBadge
              status={
                item.remarks === 'Passed'
                  ? 'PASSED'
                  : item.remarks === 'Failed'
                  ? 'FAILED'
                  : 'INCOMPLETE'
              }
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
          <div className="text-xs text-slate-500">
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
              className="text-xs px-2.5 py-1 text-indigo-700 hover:text-indigo-800 hover:border-indigo-300"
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
    <div className="space-y-6 pb-12">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {isStudent
                  ? 'My Academic Grades'
                  : isInstructor
                  ? 'Faculty Grading Portal'
                  : 'Grades & Academic Evaluations'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {isStudent
                  ? 'Official course completion records, numeric grades, and earned academic credits.'
                  : isInstructor
                  ? 'Submit, modify, and finalize official grades for students enrolled in your course sections.'
                  : 'Institutional grade management, course rosters, and official performance records.'}
              </p>
            </div>
          </div>
        </div>

        {/* Header Action: View Academic Record */}
        <div className="flex items-center gap-2.5">
          {(isStudent || isAdminOrRegistrar || isInstructor) && (
            <Button
              variant="outline"
              size="md"
              leftIcon={<FileText className="w-4 h-4 text-indigo-600" />}
              onClick={() => navigate('/academic-record')}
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
            className="text-emerald-500 hover:text-emerald-700 p-1 cursor-pointer"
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
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block">Action Failed</span>
              <span>
                {errorMessage ||
                  (gradesError instanceof Error ? gradesError.message : 'Failed to load grade records.')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetchGrades()}>
              Retry
            </Button>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4. Student View Summary Cards */}
      {isStudent && studentMetrics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              <span>Student ID</span>
            </div>
            <div className="font-mono text-base font-bold text-slate-900 mt-1">
              {user?.student?.studentNumber || 'N/A'}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Overall Grade Average</span>
              </div>
              <span className="text-[10px] text-slate-400 font-normal">All Grades</span>
            </div>
            <div className="font-mono text-base font-bold text-slate-900 mt-1">
              {studentMetrics.averageGrade}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <BookOpen className="w-4 h-4 text-sky-600" />
              <span>Total Units Earned</span>
            </div>
            <div className="text-base font-bold text-slate-900 mt-1">
              {studentMetrics.totalUnits} Units
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Passed Subjects</span>
            </div>
            <div className="text-base font-bold text-slate-900 mt-1">
              {studentMetrics.passedCount} of {studentMetrics.totalGrades}
            </div>
          </div>
        </div>
      )}

      {/* 5. View Switcher Tabs for Faculty & Admin */}
      {!isStudent && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('roster')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'roster'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Class Section Grading Sheet</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'directory'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>{isInstructor ? 'My Submitted Grades' : 'All Institutional Grades'}</span>
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. TAB: Class Section Grading Sheet (Faculty & Admin Roster Grading)       */}
      {/* ========================================================================= */}
      {!isStudent && activeTab === 'roster' && (
        <div className="space-y-5">
          {/* Offering Selector Card */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 max-w-xl">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Select Course Offering Section to Grade
                </label>
                {isLoadingOfferings ? (
                  <div className="text-xs text-slate-400 py-1">Loading assigned course offerings...</div>
                ) : !offeringsData?.data || offeringsData.data.length === 0 ? (
                  <div className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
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

              {/* Roster Summary Metrics */}
              {rosterMetrics && (
                <div className="flex items-center gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <div className="text-center px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Enrolled
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {rosterMetrics.totalEnrolled}
                    </div>
                  </div>

                  <div className="text-center px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Graded
                    </div>
                    <div className="text-sm font-bold text-emerald-800">
                      {rosterMetrics.gradedCount}
                    </div>
                  </div>

                  <div className="text-center px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                      Pending
                    </div>
                    <div className="text-sm font-bold text-amber-800">
                      {rosterMetrics.pendingCount}
                    </div>
                  </div>

                  {rosterMetrics.classAverage && (
                    <div className="text-center px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200/80">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                        Class Avg
                      </div>
                      <div className="text-sm font-bold text-indigo-800 font-mono">
                        {rosterMetrics.classAverage}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Selected Offering Metadata Preview */}
            {selectedOfferingDetail && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800">Subject:</span>
                  <span>{selectedOfferingDetail.course?.title}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800">Credits:</span>
                  <span>{selectedOfferingDetail.course?.credits} Units</span>
                </div>
                {selectedOfferingDetail.schedule && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedOfferingDetail.schedule}</span>
                  </div>
                )}
                {selectedOfferingDetail.term && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedOfferingDetail.term.name || selectedOfferingDetail.term.code}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section Student Roster Grading Table */}
          {isLoadingOfferingDetail ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-500 animate-pulse">
              Loading class section roster and grade statuses...
            </div>
          ) : !selectedOfferingDetail ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Please select a course offering above to view its student roster.
            </div>
          ) : !selectedOfferingDetail.enrollments || selectedOfferingDetail.enrollments.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
              <GraduationCap className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No students enrolled</p>
              <p className="text-xs text-slate-500 mt-1">
                There are no students registered for section {selectedOfferingDetail.section}.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Enrolled Students ({selectedOfferingDetail.enrollments.length})
                </span>
                <span className="text-xs text-slate-500">
                  Click <strong>Enter Grade</strong> to submit, or <strong>Edit</strong> to modify.
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/75 border-b border-slate-200 font-semibold text-slate-600 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Student ID</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3 text-center">Year Level</th>
                      <th className="px-4 py-3 text-center">Enrollment Status</th>
                      <th className="px-4 py-3 text-center">Final Grade</th>
                      <th className="px-4 py-3 text-center">Remarks</th>
                      <th className="px-4 py-3 text-right">Grading Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {selectedOfferingDetail.enrollments.map((enr, idx) => {
                      const student = enr.student;
                      const hasGrade = Boolean(enr.grade);
                      const isDropped = enr.status === 'DROPPED';

                      return (
                        <tr
                          key={enr.id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            isDropped ? 'bg-slate-50/50 opacity-60' : ''
                          }`}
                        >
                          <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-slate-900">
                            {student?.studentNumber || 'N/A'}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {student ? `${student.lastName}, ${student.firstName}` : 'Unknown'}
                          </td>
                          <td className="px-4 py-3 text-slate-500">{student?.email}</td>
                          <td className="px-4 py-3 text-center">
                            {student?.yearLevel ? (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
                                Year {student.yearLevel}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <StatusBadge status={enr.status} size="sm" />
                          </td>
                          <td className="px-4 py-3 text-center">
                            {hasGrade ? (
                              <span className="inline-flex items-center gap-1 font-mono font-bold text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                                {enr.grade?.numericGrade.toFixed(2)}{' '}
                                {enr.grade?.letterGrade ? `(${enr.grade.letterGrade})` : ''}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Not Graded</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {hasGrade && enr.grade?.remarks ? (
                              <StatusBadge
                                status={
                                  enr.grade.remarks === 'Passed'
                                    ? 'PASSED'
                                    : enr.grade.remarks === 'Failed'
                                    ? 'FAILED'
                                    : 'INCOMPLETE'
                                }
                                size="sm"
                              />
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {isDropped ? (
                              <span className="text-[11px] text-slate-400 italic">Dropped</span>
                            ) : hasGrade ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Pass enrollment with full courseOffering context
                                  handleOpenGradeForEnrollment({
                                    ...enr,
                                    courseOffering: selectedOfferingDetail,
                                  });
                                }}
                                className="text-xs px-2.5 py-1 text-indigo-700 hover:text-indigo-800 hover:border-indigo-300"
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
                                className="text-xs px-2.5 py-1"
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

      {/* ========================================================================= */}
      {/* 7. TAB: Grades Directory Table (Students, Admin & Faculty history)         */}
      {/* ========================================================================= */}
      {(isStudent || activeTab === 'directory') && (
        <div className="space-y-4">
          {/* Filters Toolbar */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs space-y-3">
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
                    className="text-xs text-slate-600 hover:text-slate-900"
                  >
                    Reset Filters
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Total records:{' '}
                  <strong className="text-slate-800">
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
      )}

      {/* 8. Grade Entry / Edit Modal */}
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
