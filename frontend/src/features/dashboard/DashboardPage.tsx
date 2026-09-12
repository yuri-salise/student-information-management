import type { FC } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';
import { StatCard } from './StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import type {
  AcademicTerm,
  CourseOffering,
  Program,
  Student,
  Enrollment,
  Grade,
  AcademicRecord,
  PaginatedResult,
} from '../../types';
import {
  Users,
  BookMarked,
  BookOpen,
  Calendar,
  Layers,
  ClipboardList,
  Award,
  FileText,
  Clock,
  ShieldCheck,
  AlertCircle,
  PlusCircle,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  MapPin,
  CalendarDays,
} from 'lucide-react';

const formatDateRange = (start?: string | null, end?: string | null): string => {
  if (!start || !end) return 'Dates to be announced';
  try {
    const s = new Date(start);
    const e = new Date(end);
    const sStr = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(s);
    const eStr = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(e);
    return `${sStr} – ${eStr}`;
  } catch {
    return `${start} – ${end}`;
  }
};

export const DashboardPage: FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // 1. Current Academic Term Query
  const {
    data: currentTerm,
    isLoading: isTermLoading,
    isError: isTermError,
    refetch: refetchTerm,
  } = useQuery<AcademicTerm | null>({
    queryKey: ['academic-terms', 'current'],
    queryFn: async () => {
      try {
        return await apiClient.get<AcademicTerm, AcademicTerm>('/academic-terms/current');
      } catch (err: any) {
        if (err?.statusCode === 404) return null;
        throw err;
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  // 2. ADMIN & REGISTRAR Queries
  const isAdminOrRegistrar = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';

  const {
    data: studentsData,
    isLoading: isStudentsLoading,
    refetch: refetchStudents,
  } = useQuery<PaginatedResult<Student>>({
    queryKey: ['dashboard', 'students-count'],
    queryFn: () => apiClient.get('/students', { params: { limit: 1 } }),
    enabled: isAdminOrRegistrar,
    staleTime: 60 * 1000,
  });

  const {
    data: programsData,
    isLoading: isProgramsLoading,
    refetch: refetchPrograms,
  } = useQuery<Program[]>({
    queryKey: ['dashboard', 'programs-count'],
    queryFn: () => apiClient.get('/programs'),
    enabled: isAdminOrRegistrar,
    staleTime: 60 * 1000,
  });

  const {
    data: offeringsData,
    isLoading: isOfferingsLoading,
    refetch: refetchOfferings,
  } = useQuery<PaginatedResult<CourseOffering>>({
    queryKey: ['dashboard', 'offerings-count'],
    queryFn: () => apiClient.get('/course-offerings', { params: { limit: 5 } }),
    enabled: isAdminOrRegistrar,
    staleTime: 60 * 1000,
  });

  const {
    data: enrollmentsData,
    isLoading: isEnrollmentsLoading,
    refetch: refetchEnrollments,
  } = useQuery<PaginatedResult<Enrollment>>({
    queryKey: ['dashboard', 'enrollments-count'],
    queryFn: () => apiClient.get('/enrollments', { params: { limit: 1 } }),
    enabled: isAdminOrRegistrar,
    staleTime: 60 * 1000,
  });

  // 3. INSTRUCTOR Queries
  const isInstructor = user?.role === 'INSTRUCTOR';

  const {
    data: instructorOfferings,
    isLoading: isInstructorOfferingsLoading,
    refetch: refetchInstructorOfferings,
  } = useQuery<PaginatedResult<CourseOffering>>({
    queryKey: ['dashboard', 'instructor-offerings', user?.id],
    queryFn: () => apiClient.get('/course-offerings', { params: { instructorId: user?.id, limit: 50 } }),
    enabled: isInstructor && !!user?.id,
    staleTime: 60 * 1000,
  });

  const {
    data: instructorGrades,
    isLoading: isInstructorGradesLoading,
    refetch: refetchInstructorGrades,
  } = useQuery<PaginatedResult<Grade>>({
    queryKey: ['dashboard', 'instructor-grades', user?.id],
    queryFn: () => apiClient.get('/grades', { params: { limit: 1 } }),
    enabled: isInstructor,
    staleTime: 60 * 1000,
  });

  // 4. STUDENT Queries
  const isStudent = user?.role === 'STUDENT';
  const studentProfileId = user?.student?.id;

  const {
    data: academicRecord,
    isLoading: isAcademicRecordLoading,
    refetch: refetchAcademicRecord,
  } = useQuery<AcademicRecord | null>({
    queryKey: ['dashboard', 'student-academic-record', studentProfileId],
    queryFn: async () => {
      if (!studentProfileId) return null;
      try {
        return await apiClient.get<AcademicRecord, AcademicRecord>(`/students/${studentProfileId}/academic-record`);
      } catch {
        return null;
      }
    },
    enabled: isStudent && !!studentProfileId,
    staleTime: 60 * 1000,
  });

  const {
    data: studentEnrollments,
    isLoading: isStudentEnrollmentsLoading,
    refetch: refetchStudentEnrollments,
  } = useQuery<PaginatedResult<Enrollment>>({
    queryKey: ['dashboard', 'student-enrollments', user?.id],
    queryFn: () => apiClient.get('/enrollments', { params: { limit: 50 } }),
    enabled: isStudent,
    staleTime: 60 * 1000,
  });

  // Derived metrics for Instructor
  const instructorAssignedCount = instructorOfferings?.meta?.total ?? 0;
  const instructorEnrolledTotal = (instructorOfferings?.data ?? []).reduce(
    (sum, o) => sum + (o.enrolledCount || 0),
    0,
  );
  const instructorGradesSubmitted = instructorGrades?.meta?.total ?? 0;
  const instructorGradesPending = Math.max(0, instructorEnrolledTotal - instructorGradesSubmitted);

  // Derived metrics for Student
  const activeStudentEnrollments = (studentEnrollments?.data ?? []).filter(
    (e) => e.status === 'ENROLLED',
  );
  const currentEnrolledUnits = activeStudentEnrollments.reduce(
    (sum, e) => sum + (e.courseOffering?.course?.credits ?? 0),
    0,
  );
  const latestTermRecord =
    academicRecord?.terms && academicRecord.terms.length > 0
      ? academicRecord.terms[academicRecord.terms.length - 1]
      : null;
  const termGpaDisplay =
    latestTermRecord?.termGpa !== null && latestTermRecord?.termGpa !== undefined
      ? latestTermRecord.termGpa.toFixed(2)
      : '—';
  const cumulativeGpaDisplay =
    academicRecord?.summary?.cumulativeGpa !== null && academicRecord?.summary?.cumulativeGpa !== undefined
      ? academicRecord.summary.cumulativeGpa.toFixed(2)
      : '—';
  const academicStanding = academicRecord?.summary?.academicStanding || 'Good Standing';

  const refetchAll = () => {
    refetchTerm();
    if (isAdminOrRegistrar) {
      refetchStudents();
      refetchPrograms();
      refetchOfferings();
      refetchEnrollments();
    } else if (isInstructor) {
      refetchInstructorOfferings();
      refetchInstructorGrades();
    } else if (isStudent) {
      refetchAcademicRecord();
      refetchStudentEnrollments();
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header / Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {isAdminOrRegistrar && `Welcome, ${user?.firstName || 'User'}!`}
              {isInstructor && `Welcome, Prof. ${user?.lastName || 'Instructor'}!`}
              {isStudent && `Welcome back, ${user?.firstName || 'Student'}!`}
            </h1>
            <span className="hidden sm:inline-block">
              <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {isAdminOrRegistrar &&
              'System analytics, enrollment activity, and institutional controls.'}
            {isInstructor &&
              'Your assigned course sections, student rosters, and grade submission overview.'}
            {isStudent &&
              `Student ID: ${user?.student?.studentNumber || 'Enrolled'} • Year Level: ${
                user?.student?.yearLevel ? `Year ${user.student.yearLevel}` : 'Undergraduate'
              }`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={refetchAll}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 2. Active Academic Term Banner */}
      {isTermLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs animate-pulse">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-4 w-32 bg-slate-200 rounded" />
              <div className="h-6 w-64 bg-slate-200 rounded" />
              <div className="h-4 w-48 bg-slate-100 rounded" />
            </div>
            <div className="h-10 w-36 bg-slate-200 rounded-lg" />
          </div>
        </div>
      ) : isTermError ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-4">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-rose-900">Failed to load academic term</h3>
            <p className="text-xs text-rose-700 mt-0.5">
              Could not retrieve active semester data from the server. Please verify network connectivity.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetchTerm()}>
            Retry
          </Button>
        </div>
      ) : currentTerm ? (
        <div className="relative overflow-hidden bg-gradient-to-r from-indigo-900 via-indigo-850 to-slate-900 rounded-2xl p-6 text-white shadow-md">
          {/* Background decorative glow */}
          <div
            className="absolute -right-12 -bottom-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Active Academic Term
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-indigo-100 border border-white/10">
                  Code: {currentTerm.code}
                </span>
                {currentTerm.academicYear && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-indigo-100 border border-white/10">
                    A.Y. {currentTerm.academicYear}
                  </span>
                )}
                {currentTerm.semester && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-indigo-100 border border-white/10">
                    {currentTerm.semester} Semester
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {currentTerm.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-indigo-200 mt-2">
                  <div className="flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4 text-indigo-300" />
                    <span>{formatDateRange(currentTerm.startDate, currentTerm.endDate)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-300" />
                    <span>{currentTerm._count?.offerings ?? 0} Course Offerings</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2.5">
              {isAdminOrRegistrar ? (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => navigate('/terms')}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  className="bg-white/95 text-slate-900 hover:bg-white shadow-xs font-semibold"
                >
                  Manage Terms
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => navigate('/offerings')}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  className="bg-white/95 text-slate-900 hover:bg-white shadow-xs font-semibold"
                >
                  Browse Offerings
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Calendar className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-amber-900">No Active Term Designated</h3>
              <p className="text-xs text-amber-700 mt-0.5">
                There is currently no active academic term designated in the system.
              </p>
            </div>
          </div>
          {isAdminOrRegistrar && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/terms')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              Set Active Term
            </Button>
          )}
        </div>
      )}

      {/* 3. Role-Personalized Content */}
      {isAdminOrRegistrar && (
        <div className="space-y-6">
          {/* Quick Actions Bar */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Administrative Quick Actions
              </span>
              <span className="text-xs text-slate-400">Institutional management shortcuts</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/students')}
                leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
              >
                Register Student
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/offerings')}
                leftIcon={<Layers className="w-3.5 h-3.5" />}
              >
                Create Offering
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/terms')}
                leftIcon={<Calendar className="w-3.5 h-3.5" />}
              >
                View Academic Terms
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/programs')}
                leftIcon={<BookMarked className="w-3.5 h-3.5" />}
              >
                Degree Programs
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/courses')}
                leftIcon={<BookOpen className="w-3.5 h-3.5" />}
              >
                Course Catalog
              </Button>
            </div>
          </div>

          {/* KPI Stat Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Students"
              value={studentsData?.meta?.total}
              icon={Users}
              footnote="Registered learners in system"
              isLoading={isStudentsLoading}
              variant="indigo"
              onClick={() => navigate('/students')}
            />
            <StatCard
              title="Degree Programs"
              value={programsData?.length}
              icon={BookMarked}
              footnote="Active academic curricula"
              isLoading={isProgramsLoading}
              variant="purple"
              onClick={() => navigate('/programs')}
            />
            <StatCard
              title="Course Offerings"
              value={offeringsData?.meta?.total}
              icon={Layers}
              footnote="Term course sections"
              isLoading={isOfferingsLoading}
              variant="sky"
              onClick={() => navigate('/offerings')}
            />
            <StatCard
              title="Total Enrollments"
              value={enrollmentsData?.meta?.total}
              icon={ClipboardList}
              footnote="Course section registrations"
              isLoading={isEnrollmentsLoading}
              variant="emerald"
              onClick={() => navigate('/enrollments')}
            />
          </div>

          {/* Section: Recent Offerings Preview */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Recent Course Offerings</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest sections scheduled for student enrollment
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/offerings')}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                View all offerings
              </Button>
            </div>

            {isOfferingsLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : offeringsData?.data && offeringsData.data.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/75 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                      <th className="py-3 px-4">Course</th>
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Term</th>
                      <th className="py-3 px-4">Instructor</th>
                      <th className="py-3 px-4">Schedule / Room</th>
                      <th className="py-3 px-4 text-right">Capacity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {offeringsData.data.map((offering) => (
                      <tr
                        key={offering.id}
                        className="hover:bg-slate-50/75 transition-colors cursor-pointer"
                        onClick={() => navigate('/offerings')}
                      >
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {offering.course?.code}{' '}
                          <span className="font-normal text-slate-500 text-xs block sm:inline">
                            &bull; {offering.course?.title}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                            {offering.section}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {offering.term?.code}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {offering.instructor ? (
                            <span className="text-slate-800 font-medium">
                              Prof. {offering.instructor.firstName} {offering.instructor.lastName}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          <div>{offering.schedule || 'TBA'}</div>
                          <div className="text-[11px] text-slate-400">{offering.room || 'TBA'}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">
                              {offering.enrolledCount} / {offering.capacity}
                            </span>
                            {offering.isFull ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                FULL
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {offering.availableSeats} open
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500">
                <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium">No course offerings created yet.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Create offering sections for students to enroll.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/offerings')}
                  className="mt-4"
                  leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
                >
                  Create Course Offering
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* INSTRUCTOR VIEW */}
      {isInstructor && (
        <div className="space-y-6">
          {/* Quick Actions Bar */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Instructor Shortcuts
              </span>
              <span className="text-xs text-slate-400">
                Direct links to grading sheets and assigned roster
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/grades')}
                leftIcon={<Award className="w-3.5 h-3.5" />}
              >
                Grade Submission Sheet
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/offerings')}
                leftIcon={<Layers className="w-3.5 h-3.5" />}
              >
                View Course Offerings
              </Button>
            </div>
          </div>

          {/* Instructor Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Assigned Offerings"
              value={instructorAssignedCount}
              icon={Layers}
              footnote="Sections assigned for teaching"
              isLoading={isInstructorOfferingsLoading}
              variant="indigo"
              onClick={() => navigate('/offerings')}
            />
            <StatCard
              title="Total Enrolled Students"
              value={instructorEnrolledTotal}
              icon={Users}
              footnote="Students in your course sections"
              isLoading={isInstructorOfferingsLoading}
              variant="sky"
            />
            <StatCard
              title="Submitted Grades"
              value={instructorGradesSubmitted}
              icon={CheckCircle2}
              footnote="Completed academic evaluations"
              isLoading={isInstructorGradesLoading}
              variant="emerald"
              onClick={() => navigate('/grades')}
            />
            <StatCard
              title="Pending Grades"
              value={instructorGradesPending}
              icon={Clock}
              footnote="Awaiting final grade submission"
              isLoading={isInstructorOfferingsLoading || isInstructorGradesLoading}
              variant={instructorGradesPending > 0 ? 'amber' : 'emerald'}
              onClick={() => navigate('/grades')}
            />
          </div>

          {/* Instructor's Assigned Offerings List */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">My Assigned Sections</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Course sections currently assigned under your faculty profile
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/grades')}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Go to Grade Sheet
              </Button>
            </div>

            {isInstructorOfferingsLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : instructorOfferings?.data && instructorOfferings.data.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/75 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                      <th className="py-3 px-4">Course</th>
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Term</th>
                      <th className="py-3 px-4">Schedule</th>
                      <th className="py-3 px-4">Room</th>
                      <th className="py-3 px-4 text-center">Enrolled</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {instructorOfferings.data.map((offering) => (
                      <tr key={offering.id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {offering.course?.code}
                          <span className="font-normal text-slate-500 text-xs block">
                            {offering.course?.title}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {offering.section}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {offering.term?.code}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 font-medium">
                          {offering.schedule || 'TBA'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {offering.room || 'TBA'}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            {offering.enrolledCount} / {offering.capacity}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate('/grades')}
                            leftIcon={<Award className="w-3.5 h-3.5" />}
                          >
                            Grade Section
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500">
                <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium">No course offerings currently assigned.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Contact the Academic Registrar to assign course offerings to your account.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDENT VIEW */}
      {isStudent && (
        <div className="space-y-6">
          {/* Quick Actions Bar */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Student Academic Center
              </span>
              <span className="text-xs text-slate-400">
                Direct shortcuts for enrollment registration and transcripts
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/offerings')}
                leftIcon={<Layers className="w-3.5 h-3.5" />}
              >
                Browse Offerings
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/academic-record')}
                leftIcon={<FileText className="w-3.5 h-3.5" />}
              >
                View Transcript
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/enrollments')}
                leftIcon={<ClipboardList className="w-3.5 h-3.5" />}
              >
                My Enrollments
              </Button>
            </div>
          </div>

          {/* Student Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Enrolled Units"
              value={currentEnrolledUnits}
              icon={BookOpen}
              footnote="Current semester enrolled units"
              isLoading={isStudentEnrollmentsLoading}
              variant="indigo"
              onClick={() => navigate('/enrollments')}
            />
            <StatCard
              title="Term GPA"
              value={termGpaDisplay}
              icon={Award}
              footnote="Semester academic performance"
              isLoading={isAcademicRecordLoading}
              variant="emerald"
              onClick={() => navigate('/academic-record')}
            />
            <StatCard
              title="Cumulative GPA"
              value={cumulativeGpaDisplay}
              icon={GraduationCap}
              footnote="Cumulative grade point average"
              isLoading={isAcademicRecordLoading}
              variant="purple"
              onClick={() => navigate('/academic-record')}
            />
            <StatCard
              title="Academic Standing"
              value={academicStanding}
              icon={ShieldCheck}
              footnote="Official standing status"
              isLoading={isAcademicRecordLoading}
              variant={
                academicStanding.includes('Probation') || academicStanding.includes('Warning')
                  ? 'amber'
                  : 'emerald'
              }
              badge={
                <StatusBadge
                  status={
                    academicStanding.includes('Dean')
                      ? 'HONORS'
                      : academicStanding.includes('Probation')
                      ? 'PROBATION'
                      : 'GOOD_STANDING'
                  }
                  size="sm"
                  customLabel={academicStanding}
                  showIcon={false}
                />
              }
              onClick={() => navigate('/academic-record')}
            />
          </div>

          {/* Student's Current Enrolled Courses */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Current Semester Classes</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your registered courses, lecture schedules, and grade progress
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/offerings')}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Enroll More Courses
              </Button>
            </div>

            {isStudentEnrollmentsLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : studentEnrollments?.data && studentEnrollments.data.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/75 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                      <th className="py-3 px-4">Course</th>
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Credits</th>
                      <th className="py-3 px-4">Instructor</th>
                      <th className="py-3 px-4">Schedule & Room</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {studentEnrollments.data.map((enrollment) => {
                      const offering = enrollment.courseOffering;
                      const course = offering?.course;
                      const grade = enrollment.grade;

                      return (
                        <tr key={enrollment.id} className="hover:bg-slate-50/75 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-slate-900">
                            {course?.code}
                            <span className="font-normal text-slate-500 text-xs block">
                              {course?.title}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                              {offering?.section}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">
                            {course?.credits} units
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700">
                            {offering?.instructor ? (
                              <span className="font-medium text-slate-800">
                                Prof. {offering.instructor.firstName} {offering.instructor.lastName}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">TBA</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            <div className="flex items-center gap-1 font-medium text-slate-700">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{offering?.schedule || 'TBA'}</span>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span>{offering?.room || 'TBA'}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={enrollment.status} size="sm" />
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {grade ? (
                              <div className="inline-flex flex-col items-end">
                                <span className="font-bold text-slate-900 text-xs">
                                  {grade.numericGrade.toFixed(2)} ({grade.letterGrade})
                                </span>
                                {grade.remarks && (
                                  <span className="text-[10px] text-emerald-600 font-semibold">
                                    {grade.remarks}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic">In Progress</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium">You are not enrolled in any courses yet.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Browse the active course offerings to register for classes.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/offerings')}
                  className="mt-4"
                  leftIcon={<Layers className="w-3.5 h-3.5" />}
                >
                  Browse Course Offerings
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
