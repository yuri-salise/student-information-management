import { useState, useEffect, useMemo, type FC } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  Printer,
  Award,
  Calendar,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Clock,
  BookOpen,
  GraduationCap,
  Percent,
  Search,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAcademicRecord } from './useAcademicRecord';
import { StudentSearchSelect } from '../students/StudentSearchSelect';
import { resolveGradeStatus } from '../../types/grade';

export const AcademicRecordPage: FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const isStudent = user?.role === 'STUDENT';
  const isAdminOrStaff =
    user?.role === 'ADMIN' || user?.role === 'REGISTRAR' || user?.role === 'INSTRUCTOR';

  // Target Student Resolution:
  // For students: strictly their own profile ID
  // For staff: either from URL query param `studentId`, or selected from search combobox
  const queryStudentId = searchParams.get('studentId');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    isStudent ? user?.student?.id || '' : queryStudentId || '',
  );

  // Sync selectedStudentId with URL param or current student profile
  useEffect(() => {
    if (isStudent) {
      if (user?.student?.id && selectedStudentId !== user.student.id) {
        setSelectedStudentId(user.student.id);
      }
    } else {
      if (queryStudentId && queryStudentId !== selectedStudentId) {
        setSelectedStudentId(queryStudentId);
      }
    }
  }, [isStudent, user?.student?.id, queryStudentId, selectedStudentId]);

  // Handle staff selecting/changing student
  const handleStudentSelect = (newId: string) => {
    setSelectedStudentId(newId);
    if (newId) {
      setSearchParams({ studentId: newId });
    } else {
      setSearchParams({});
    }
  };

  // Fetch Academic Record
  const {
    data: record,
    isLoading: isLoadingRecord,
    isError,
    error,
    refetch,
  } = useAcademicRecord(selectedStudentId || null);

  const handlePrint = () => {
    window.print();
  };

  // Calculate Academic Standing styling
  const standingBadge = useMemo(() => {
    const standing = record?.summary?.academicStanding || 'Good Standing';
    if (standing.includes('First Honors')) {
      return {
        label: "Dean's List (First Honors)",
        icon: Sparkles,
        containerClass:
          'bg-gradient-to-r from-amber-600 to-yellow-600 text-white border-yellow-500/40 shadow-md shadow-amber-950/40',
        iconClass: 'text-yellow-100',
        level: 'highest',
      };
    }
    if (standing.includes('Second Honors')) {
      return {
        label: "Dean's List (Second Honors)",
        icon: Award,
        containerClass:
          'bg-gradient-to-r from-garnet to-flame text-white border-flame/40 shadow-md shadow-garnet/30',
        iconClass: 'text-white',
        level: 'high',
      };
    }
    if (standing.includes('Warning')) {
      return {
        label: 'Academic Warning',
        icon: AlertTriangle,
        containerClass: 'bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-500/40',
        iconClass: 'text-amber-600 dark:text-amber-400',
        level: 'warning',
      };
    }
    if (standing.includes('Probation')) {
      return {
        label: 'Academic Probation',
        icon: AlertCircle,
        containerClass: 'bg-rose-100 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-500/40',
        iconClass: 'text-rose-600 dark:text-rose-400',
        level: 'danger',
      };
    }
    if (standing.includes('No Grades')) {
      return {
        label: 'No Grades Recorded',
        icon: Clock,
        containerClass: 'bg-canvas-surface text-champagne-muted border-garnet/30',
        iconClass: 'text-champagne-muted',
        level: 'neutral',
      };
    }
    return {
      label: 'Good Standing',
      icon: ShieldCheck,
      containerClass: 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/40',
      iconClass: 'text-emerald-600 dark:text-emerald-400',
      level: 'good',
    };
  }, [record?.summary?.academicStanding]);

  // Completion percentage
  const completionPercentage = useMemo(() => {
    if (!record?.summary?.totalCreditsAttempted) return 0;
    return Math.round(
      (record.summary.totalCreditsEarned / record.summary.totalCreditsAttempted) * 100,
    );
  }, [record?.summary]);

  const StandingIcon = standingBadge.icon;

  return (
    <div className="space-y-6 pb-16 print:p-0 print:m-0 print:space-y-4 animate-fade-in print:animate-none relative">
      {/* ========================================================================= */}
      {/* 1. Official Transcript Print Header (PRINT ONLY)                         */}
      {/* ========================================================================= */}
      <div className="hidden print:block text-center border-b-2 border-slate-900 pb-4 mb-4">
        <div className="text-[11px] font-bold uppercase tracking-widest text-slate-700">
          Republic of the Philippines • Commission on Higher Education
        </div>
        <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase mt-1">
          State University System Academic Portal
        </h1>
        <div className="text-xs font-semibold text-slate-700">
          Office of the University Registrar • Student Records Management Division
        </div>
        <div className="mt-2 inline-block border-y border-slate-800 px-6 py-0.5 font-bold uppercase tracking-wider text-xs">
          Official Transcript of Academic Record
        </div>
        <div className="text-[10px] text-slate-500 mt-1">
          Date Printed: {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. Interactive Screen Header & Selector (SCREEN ONLY)                    */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-garnet/30 border border-flame/30 flex items-center justify-center text-flame shadow-md shadow-black/20">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-champagne-light">
              Official Academic Record
            </h1>
            <p className="text-xs text-champagne-muted mt-0.5">
              Comprehensive student academic transcript, cumulative GPA calculations, and term records.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Staff Student Selector */}
          {isAdminOrStaff && (
            <div className="w-72 sm:w-80">
              <StudentSearchSelect
                id="academic-record-student-select"
                compact
                placeholder="Search student by #, name, email..."
                value={selectedStudentId}
                onChange={handleStudentSelect}
              />
            </div>
          )}

          {/* Print Button */}
          <Button
            variant="primary"
            size="md"
            leftIcon={<Printer className="w-4 h-4" />}
            onClick={handlePrint}
            disabled={!record}
          >
            Print Transcript
          </Button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. Error Banner                                                           */}
      {/* ========================================================================= */}
      {isError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-200 flex items-start justify-between gap-3 shadow-md shadow-black/20 print:hidden"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-rose-800 dark:text-rose-300">Failed to load academic record</span>
              <span>
                {error instanceof Error ? error.message : 'Could not retrieve academic transcript.'}
              </span>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/40">
            Retry
          </Button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. Loading State                                                          */}
      {/* ========================================================================= */}
      {isLoadingRecord && (
        <div className="bg-canvas-surface rounded-xl border border-garnet/30 p-16 text-center space-y-3 print:hidden">
          <div className="w-8 h-8 border-3 border-flame border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-champagne-muted">
            Calculating cumulative GPA and loading official transcript...
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. Missing Student Warning (Students without profile)                      */}
      {/* ========================================================================= */}
      {!isLoadingRecord && !record && isStudent && !user?.student?.id && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 rounded-xl p-8 text-center text-xs text-amber-900 dark:text-amber-200 space-y-2 print:hidden">
          <GraduationCap className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
          <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300">No Student Profile Linked</h3>
          <p className="max-w-md mx-auto text-amber-800/80 dark:text-amber-200/80">
            Your user account is not currently linked to an active student record. Please contact the University Registrar to verify your enrollment.
          </p>
        </div>
      )}

      {/* Staff: No Student Selected State */}
      {!isLoadingRecord && !record && !isStudent && !selectedStudentId && (
        <div className="bg-canvas-surface border border-garnet/30 rounded-xl p-12 text-center text-xs space-y-3 print:hidden">
          <div className="w-12 h-12 rounded-full bg-garnet/10 dark:bg-garnet/25 border border-garnet/30 flex items-center justify-center mx-auto text-flame">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-champagne-light">No Student Selected</h3>
          <p className="max-w-md mx-auto text-champagne-muted">
            Search for an active student using the search bar in the toolbar above by student number, name, or email to inspect their official academic record.
          </p>
        </div>
      )}

      {/* Staff: Selected Student with No Record Found */}
      {!isLoadingRecord && !record && !isStudent && selectedStudentId && !isError && (
        <div className="bg-canvas-surface border border-garnet/30 rounded-xl p-12 text-center text-xs space-y-3 print:hidden">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-500">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-champagne-light">No Academic History Found</h3>
          <p className="max-w-md mx-auto text-champagne-muted">
            This student has not yet enrolled in any academic terms or has no graded courses recorded.
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. Transcript Content (Demographic Header, Metrics, and Term Cards)       */}
      {/* ========================================================================= */}
      {record && (
        <div className="space-y-6 print:space-y-4">
          {/* Demographic & Standing Banner */}
          <div className="bg-canvas-surface rounded-xl border border-garnet/30 p-5 shadow-md shadow-black/20 print:p-3 print:border-slate-400 print:shadow-none print:bg-white">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              {/* Student Demographics */}
              <div className="space-y-3 flex-1">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl font-bold text-champagne-light tracking-tight print:text-slate-900">
                      {record.fullName}
                    </h2>
                    <StatusBadge status={record.status} size="sm" />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-champagne-muted mt-1 print:text-slate-600">
                    <span className="font-mono font-bold text-champagne-light print:text-slate-900">
                      ID: {record.studentNumber}
                    </span>
                    <span>•</span>
                    <span className="text-champagne-muted print:text-slate-500">{record.email}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-garnet/20 print:border-slate-300">
                  <div>
                    <span className="text-champagne-muted/70 text-[11px] block print:text-slate-400">Degree Program:</span>
                    <span className="font-semibold text-champagne print:text-slate-800">
                      {record.programCode} — {record.programName}
                    </span>
                  </div>
                  <div>
                    <span className="text-champagne-muted/70 text-[11px] block print:text-slate-400">Academic Classification:</span>
                    <span className="font-semibold text-champagne print:text-slate-800">
                      Year Level {record.yearLevel} (Undergraduate)
                    </span>
                  </div>
                </div>
              </div>

              {/* Honors Standing & Cumulative GPA Highlight Block */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end justify-between gap-3 shrink-0">
                {/* Honors Standing Badge */}
                <div
                  className={`px-3.5 py-1.5 rounded-xl border flex items-center gap-2 font-bold text-xs ${standingBadge.containerClass}`}
                >
                  <StandingIcon className={`w-4 h-4 ${standingBadge.iconClass}`} />
                  <span>{standingBadge.label}</span>
                </div>

                {/* Cumulative GPA Highlight */}
                <div className="text-left sm:text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-champagne-muted print:text-slate-400">
                    Cumulative GPA
                  </div>
                  <div className="font-mono text-3xl font-black text-champagne-light tracking-tight mt-0.5 print:text-slate-900">
                    {record.summary.cumulativeGpa !== null
                      ? record.summary.cumulativeGpa.toFixed(2)
                      : 'N/A'}
                  </div>
                  <div className="text-[10px] text-champagne-muted/70 mt-0.5 print:text-slate-500">
                    Philippine Collegiate Scale (1.00 Highest)
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-garnet/20 print:border-slate-300 print:mt-3 print:pt-2">
              <div className="bg-maroon-dark/60 rounded-lg p-3 border border-garnet/30 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-champagne-muted flex items-center gap-1 print:text-slate-400">
                  <BookOpen className="w-3 h-3 text-flame" />
                  Units Attempted
                </div>
                <div className="text-base font-bold text-champagne-light mt-1 font-mono print:text-slate-900">
                  {record.summary.totalCreditsAttempted} Units
                </div>
              </div>

              <div className="bg-maroon-dark/60 rounded-lg p-3 border border-garnet/30 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1 print:text-emerald-700">
                  <Award className="w-3 h-3 text-emerald-400" />
                  Units Earned
                </div>
                <div className="text-base font-bold text-emerald-300 mt-1 font-mono print:text-emerald-800">
                  {record.summary.totalCreditsEarned} Units
                </div>
              </div>

              <div className="bg-maroon-dark/60 rounded-lg p-3 border border-garnet/30 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-flame flex items-center gap-1 print:text-indigo-700">
                  <Percent className="w-3 h-3 text-flame" />
                  Completion Rate
                </div>
                <div className="text-base font-bold text-champagne-light mt-1 font-mono print:text-indigo-800">
                  {completionPercentage}%
                </div>
              </div>

              <div className="bg-maroon-dark/60 rounded-lg p-3 border border-garnet/30 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-champagne-muted flex items-center gap-1 print:text-slate-400">
                  <Calendar className="w-3 h-3 text-flame" />
                  Terms Recorded
                </div>
                <div className="text-base font-bold text-champagne-light mt-1 print:text-slate-900">
                  {record.terms.length} Semester{record.terms.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* Term-by-Term Breakdown Cards                                              */}
          {/* ========================================================================= */}
          {record.terms.length === 0 ? (
            <div className="bg-canvas-surface rounded-xl border border-dashed border-garnet/40 p-10 text-center print:border-slate-300 print:bg-white">
              <Calendar className="w-8 h-8 text-flame/70 mx-auto mb-2 print:text-slate-400" />
              <p className="text-sm font-semibold text-champagne-light print:text-slate-700">No terms recorded</p>
              <p className="text-xs text-champagne-muted mt-1 print:text-slate-500">
                There are no completed academic terms or submitted grades for this student yet.
              </p>
            </div>
          ) : (
            record.terms.map((term, tIdx) => (
              <div
                key={term.termId || tIdx}
                className="bg-canvas-surface rounded-xl border border-garnet/30 shadow-md shadow-black/20 overflow-hidden card-hover print:transform-none print:border-slate-400 print:shadow-none print:break-inside-avoid print:bg-white"
              >
                {/* Term Header Banner */}
                <div className="px-4 py-3 bg-maroon-dark/80 border-b border-garnet/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 print:bg-slate-100 print:border-slate-400">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-xs bg-canvas-root px-2 py-0.5 rounded border border-garnet/40 text-champagne-light print:bg-white print:border-slate-400 print:text-slate-900">
                      {term.termCode}
                    </span>
                    <div>
                      <h3 className="text-xs font-bold text-champagne-light print:text-slate-900">
                        {term.termName || `${term.academicYear} ${term.semester}`}
                      </h3>
                      <span className="text-[11px] text-champagne-muted print:text-slate-500">
                        Academic Year {term.academicYear} • {term.semester}
                      </span>
                    </div>
                  </div>

                  {/* Term Summary Statistics */}
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-champagne-muted text-[11px] print:text-slate-400">Units: </span>
                      <strong className="text-champagne-light print:text-slate-800">
                        {term.termCreditsEarned} / {term.termCreditsAttempted}
                      </strong>
                    </div>
                    <div>
                      <span className="text-champagne-muted text-[11px] print:text-slate-400">Term GPA: </span>
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-rose-100 dark:bg-garnet/30 text-rose-900 dark:text-champagne border border-rose-300 dark:border-flame/40 print:bg-white print:border-slate-300 print:text-indigo-800">
                        {term.termGpa !== null ? term.termGpa.toFixed(2) : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Term Courses Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-maroon-dark/60 border-b border-garnet/30 font-semibold text-champagne-muted uppercase tracking-wider print:border-slate-300 print:bg-slate-100/70 print:text-slate-600">
                      <tr>
                        <th className="px-4 py-2.5">Course Code</th>
                        <th className="px-4 py-2.5">Course Description</th>
                        <th className="px-4 py-2.5 text-center">Section</th>
                        <th className="px-4 py-2.5 text-center">Units</th>
                        <th className="px-4 py-2.5 text-center">Final Grade</th>
                        <th className="px-4 py-2.5 text-center">Letter</th>
                        <th className="px-4 py-2.5 text-center">Remarks</th>
                        <th className="px-4 py-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-garnet/20 bg-transparent print:divide-slate-200 print:bg-white">
                      {term.courses.map((c, cIdx) => (
                        <tr
                          key={`${c.courseCode}-${cIdx}`}
                          className="hover:bg-maroon-dark/40 transition-colors print:hover:bg-transparent"
                        >
                          <td className="px-4 py-2.5 font-mono font-bold text-champagne-light print:text-slate-900">
                            {c.courseCode}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-champagne print:text-slate-800">
                            {c.courseTitle}
                          </td>
                          <td className="px-4 py-2.5 text-center font-mono text-champagne-muted print:text-slate-600">
                            {c.section}
                          </td>
                          <td className="px-4 py-2.5 text-center font-semibold text-champagne-light print:text-slate-700">
                            {c.credits}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {c.numericGrade !== null ? (
                              <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-500/40 text-xs print:bg-white print:border-none print:text-emerald-800">
                                {c.numericGrade.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-champagne-muted/50 italic print:text-slate-400">Pending</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center font-mono font-bold text-champagne-light print:text-slate-800">
                            {c.letterGrade || '—'}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {c.remarks ? (
                              <StatusBadge
                                status={resolveGradeStatus(c.remarks, c.numericGrade)}
                                size="sm"
                              />
                            ) : (
                              <span className="text-champagne-muted/50 print:text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <StatusBadge status={c.status} size="sm" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}

          {/* ========================================================================= */}
          {/* Official Transcript Print Footer (PRINT ONLY)                             */}
          {/* ========================================================================= */}
          <div className="hidden print:block pt-8 mt-8 border-t-2 border-slate-900 space-y-6 text-xs text-slate-800 break-inside-avoid">
            <div>
              <span className="font-bold block uppercase text-[10px] tracking-wider text-slate-600 mb-1">
                Official Grading Scale & Equivalence:
              </span>
              <p className="text-[9px] text-slate-600 leading-relaxed">
                1.00 Excellent (97–100%) • 1.25 Very Good (94–96%) • 1.50 Very Good (91–93%) • 1.75 Good (88–90%) • 2.00 Good (85–87%) • 2.25 Fair (82–84%) • 2.50 Fair (79–81%) • 2.75 Passing (76–78%) • 3.00 Passing (75%) • 5.00 Failed (Below 75%) • INC Incomplete • DRP Dropped.
              </p>
            </div>

            <p className="text-[10px] text-slate-600 italic">
              I hereby certify that the foregoing is a true, complete, and official transcript of the academic record of the student named above as recorded in the archives of this institution.
            </p>

            <div className="grid grid-cols-3 gap-8 pt-8 text-center text-xs">
              <div>
                <div className="border-b border-slate-900 h-8" />
                <div className="font-bold text-slate-900 mt-1">Evaluated by</div>
                <div className="text-[10px] text-slate-500">Records Evaluator</div>
              </div>

              <div className="flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-full border-2 border-dashed border-slate-400 flex items-center justify-center text-[9px] text-slate-400 font-bold uppercase text-center p-1">
                  Official Seal
                </div>
              </div>

              <div>
                <div className="border-b border-slate-900 h-8" />
                <div className="font-bold text-slate-900 mt-1">University Registrar</div>
                <div className="text-[10px] text-slate-500">Authorized Signature</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
