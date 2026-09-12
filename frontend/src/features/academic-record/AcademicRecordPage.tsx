import { useState, useEffect, useMemo, type FC, type ChangeEvent } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAcademicRecord } from './useAcademicRecord';
import { useStudents } from '../students/useStudents';

export const AcademicRecordPage: FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const isStudent = user?.role === 'STUDENT';
  const isAdminOrStaff =
    user?.role === 'ADMIN' || user?.role === 'REGISTRAR' || user?.role === 'INSTRUCTOR';

  // Target Student Resolution:
  // For students: strictly their own profile ID
  // For staff: either from URL query param `studentId`, or selected from dropdown
  const queryStudentId = searchParams.get('studentId');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    isStudent ? user?.student?.id || '' : queryStudentId || '',
  );

  // Query student directory for staff dropdown
  const { data: studentsData, isLoading: isLoadingStudents } = useStudents({
    limit: 100,
    status: 'ACTIVE',
  });

  // Auto-select first student if none selected yet for staff
  useEffect(() => {
    if (isStudent) {
      if (user?.student?.id && selectedStudentId !== user.student.id) {
        setSelectedStudentId(user.student.id);
      }
    } else {
      if (queryStudentId) {
        setSelectedStudentId(queryStudentId);
      } else if (!selectedStudentId && studentsData?.data && studentsData.data.length > 0) {
        const firstId = studentsData.data[0].id;
        setSelectedStudentId(firstId);
        setSearchParams({ studentId: firstId }, { replace: true });
      }
    }
  }, [isStudent, user?.student?.id, queryStudentId, selectedStudentId, studentsData, setSearchParams]);

  // Handle staff changing student selector
  const handleStudentChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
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
          'bg-gradient-to-r from-amber-500 to-yellow-500 text-white border-yellow-400 shadow-sm shadow-amber-500/20',
        iconClass: 'text-yellow-100',
        level: 'highest',
      };
    }
    if (standing.includes('Second Honors')) {
      return {
        label: "Dean's List (Second Honors)",
        icon: Award,
        containerClass:
          'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-400 shadow-sm shadow-indigo-600/20',
        iconClass: 'text-indigo-100',
        level: 'high',
      };
    }
    if (standing.includes('Warning')) {
      return {
        label: 'Academic Warning',
        icon: AlertTriangle,
        containerClass: 'bg-amber-50 text-amber-800 border-amber-300',
        iconClass: 'text-amber-600',
        level: 'warning',
      };
    }
    if (standing.includes('Probation')) {
      return {
        label: 'Academic Probation',
        icon: AlertCircle,
        containerClass: 'bg-rose-50 text-rose-800 border-rose-300',
        iconClass: 'text-rose-600',
        level: 'danger',
      };
    }
    if (standing.includes('No Grades')) {
      return {
        label: 'No Grades Recorded',
        icon: Clock,
        containerClass: 'bg-slate-100 text-slate-700 border-slate-300',
        iconClass: 'text-slate-500',
        level: 'neutral',
      };
    }
    return {
      label: 'Good Standing',
      icon: ShieldCheck,
      containerClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      iconClass: 'text-emerald-600',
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
    <div className="space-y-6 pb-16 print:p-0 print:m-0 print:space-y-4">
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
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Official Academic Record
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Comprehensive student academic transcript, cumulative GPA calculations, and term records.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Staff Student Selector */}
          {isAdminOrStaff && (
            <div className="w-64">
              <Select
                aria-label="Select Student to Inspect"
                value={selectedStudentId}
                onChange={handleStudentChange}
                disabled={isLoadingStudents}
                className="text-xs py-1.5 font-medium"
              >
                {studentsData?.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentNumber} — {s.lastName}, {s.firstName}
                  </option>
                ))}
              </Select>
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
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start justify-between gap-3 shadow-xs print:hidden"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block">Failed to load academic record</span>
              <span>
                {error instanceof Error ? error.message : 'Could not retrieve academic transcript.'}
              </span>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. Loading State                                                          */}
      {/* ========================================================================= */}
      {isLoadingRecord && (
        <div className="bg-white rounded-xl border border-slate-200 p-16 text-center space-y-3 print:hidden">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-500">
            Calculating cumulative GPA and loading official transcript...
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. Missing Student Warning (Students without profile)                      */}
      {/* ========================================================================= */}
      {!isLoadingRecord && !record && isStudent && !user?.student?.id && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 text-center text-xs text-amber-800 space-y-2 print:hidden">
          <GraduationCap className="w-10 h-10 text-amber-600 mx-auto" />
          <h3 className="text-sm font-bold text-amber-900">No Student Profile Linked</h3>
          <p className="max-w-md mx-auto text-amber-700">
            Your user account is not currently linked to an active student record. Please contact the University Registrar to verify your enrollment.
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. Transcript Content (Demographic Header, Metrics, and Term Cards)       */}
      {/* ========================================================================= */}
      {record && (
        <div className="space-y-6 print:space-y-4">
          {/* Demographic & Standing Banner */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs print:p-3 print:border-slate-400 print:shadow-none">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              {/* Student Demographics */}
              <div className="space-y-3 flex-1">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                      {record.fullName}
                    </h2>
                    <StatusBadge status={record.status} size="sm" />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                    <span className="font-mono font-bold text-slate-900">
                      ID: {record.studentNumber}
                    </span>
                    <span>•</span>
                    <span className="text-slate-500">{record.email}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 print:border-slate-300">
                  <div>
                    <span className="text-slate-400 text-[11px] block">Degree Program:</span>
                    <span className="font-semibold text-slate-800">
                      {record.programCode} — {record.programName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Academic Classification:</span>
                    <span className="font-semibold text-slate-800">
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
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Cumulative GPA
                  </div>
                  <div className="font-mono text-3xl font-black text-slate-900 tracking-tight mt-0.5">
                    {record.summary.cumulativeGpa !== null
                      ? record.summary.cumulativeGpa.toFixed(2)
                      : 'N/A'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Philippine Collegiate Scale (1.00 Highest)
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-100 print:border-slate-300 print:mt-3 print:pt-2">
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  Units Attempted
                </div>
                <div className="text-base font-bold text-slate-900 mt-1 font-mono">
                  {record.summary.totalCreditsAttempted} Units
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  Units Earned
                </div>
                <div className="text-base font-bold text-emerald-800 mt-1 font-mono">
                  {record.summary.totalCreditsEarned} Units
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                  <Percent className="w-3 h-3" />
                  Completion Rate
                </div>
                <div className="text-base font-bold text-indigo-800 mt-1 font-mono">
                  {completionPercentage}%
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60 print:bg-white print:border-slate-300">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Terms Recorded
                </div>
                <div className="text-base font-bold text-slate-900 mt-1">
                  {record.terms.length} Semester{record.terms.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* Term-by-Term Breakdown Cards                                              */}
          {/* ========================================================================= */}
          {record.terms.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
              <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No terms recorded</p>
              <p className="text-xs text-slate-500 mt-1">
                There are no completed academic terms or submitted grades for this student yet.
              </p>
            </div>
          ) : (
            record.terms.map((term, tIdx) => (
              <div
                key={term.termId || tIdx}
                className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden print:border-slate-400 print:shadow-none print:break-inside-avoid"
              >
                {/* Term Header Banner */}
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 print:bg-slate-100 print:border-slate-400">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-xs bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-900 print:border-slate-400">
                      {term.termCode}
                    </span>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">
                        {term.termName || `${term.academicYear} ${term.semester}`}
                      </h3>
                      <span className="text-[11px] text-slate-500">
                        Academic Year {term.academicYear} • {term.semester}
                      </span>
                    </div>
                  </div>

                  {/* Term Summary Statistics */}
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px]">Units: </span>
                      <strong className="text-slate-800">
                        {term.termCreditsEarned} / {term.termCreditsAttempted}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Term GPA: </span>
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200/70 print:bg-white print:border-slate-300">
                        {term.termGpa !== null ? term.termGpa.toFixed(2) : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Term Courses Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100/70 border-b border-slate-200 font-semibold text-slate-600 uppercase tracking-wider print:border-slate-300">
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
                    <tbody className="divide-y divide-slate-100 bg-white print:divide-slate-200">
                      {term.courses.map((c, cIdx) => (
                        <tr
                          key={`${c.courseCode}-${cIdx}`}
                          className="hover:bg-slate-50/60 transition-colors"
                        >
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                            {c.courseCode}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-800">
                            {c.courseTitle}
                          </td>
                          <td className="px-4 py-2.5 text-center font-mono text-slate-600">
                            {c.section}
                          </td>
                          <td className="px-4 py-2.5 text-center font-semibold text-slate-700">
                            {c.credits}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {c.numericGrade !== null ? (
                              <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-xs print:bg-white print:border-none">
                                {c.numericGrade.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Pending</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center font-mono font-bold text-slate-800">
                            {c.letterGrade || '—'}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {c.remarks ? (
                              <StatusBadge
                                status={
                                  c.remarks === 'Passed'
                                    ? 'PASSED'
                                    : c.remarks === 'Failed'
                                    ? 'FAILED'
                                    : 'INCOMPLETE'
                                }
                                size="sm"
                              />
                            ) : (
                              <span className="text-slate-400">—</span>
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
