import type { FC } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  BookOpen,
  Award,
  Layers,
  Edit2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useStudent, useStudentAcademicRecord } from './useStudents';
import type { Student } from '../../types/student';

export interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId?: string | null;
  onEdit?: (student: Student) => void;
  canEdit?: boolean;
}

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  } catch {
    return dateStr;
  }
};

export const StudentDetailModal: FC<StudentDetailModalProps> = ({
  isOpen,
  onClose,
  studentId,
  onEdit,
  canEdit = false,
}) => {
  const {
    data: student,
    isLoading: isStudentLoading,
    isError: isStudentError,
  } = useStudent(isOpen ? studentId : null);

  const {
    data: academicRecord,
    isLoading: isRecordLoading,
  } = useStudentAcademicRecord(isOpen ? studentId : null);

  const handleEditClick = () => {
    if (student && onEdit) {
      onEdit(student);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="full"
      title="Student Profile & Academic Record"
      description="Official institutional student profile, demographic records, and academic standing summary."
      footer={
        <>
          <Button variant="outline" size="md" onClick={onClose}>
            Close
          </Button>
          {canEdit && student && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Edit2 className="w-4 h-4" />}
              onClick={handleEditClick}
            >
              Edit Student
            </Button>
          )}
        </>
      }
    >
      {isStudentLoading ? (
        <div className="space-y-6 animate-pulse p-2">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-maroon-dark/60 border border-garnet/30" />
            <div className="space-y-2 flex-1">
              <div className="h-6 bg-maroon-dark/60 rounded w-1/3" />
              <div className="h-4 bg-canvas-surface rounded w-1/4" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-24 bg-maroon-dark/40 rounded-xl border border-garnet/20" />
            <div className="h-24 bg-maroon-dark/40 rounded-xl border border-garnet/20" />
            <div className="h-24 bg-maroon-dark/40 rounded-xl border border-garnet/20" />
          </div>
        </div>
      ) : isStudentError || !student ? (
        <div className="p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-rose-950/40 border border-rose-500/30 flex items-center justify-center mx-auto mb-3 text-rose-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-champagne">Student Record Not Found</h3>
          <p className="text-xs text-champagne-muted mt-1 max-w-sm mx-auto">
            Unable to retrieve the requested student details. The record may have been deleted or
            you do not have permission to access it.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Header Profile Summary */}
          <div className="bg-maroon-dark/80 rounded-2xl p-5 border border-garnet/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md shadow-black/20">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-garnet to-maroon text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-md shadow-black/20 border border-flame/30">
                {student.firstName?.[0] ?? ''}
                {student.lastName?.[0] ?? ''}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-champagne-light leading-tight">
                    {student.firstName} {student.lastName}
                  </h3>
                  <StatusBadge status={student.status} size="sm" />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-champagne-muted mt-1.5 font-medium">
                  <span className="font-mono text-champagne bg-canvas-surface px-2 py-0.5 rounded border border-garnet/40">
                    ID: {student.studentNumber}
                  </span>
                  <span>•</span>
                  <span>Year Level: {student.yearLevel}</span>
                  {student.program && (
                    <>
                      <span>•</span>
                      <span className="text-flame font-semibold">
                        {student.program.code} — {student.program.name}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Demographic & Program Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Academic Program Information */}
            <div className="bg-maroon-dark/60 rounded-xl border border-garnet/30 p-4 space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-garnet/20 text-xs font-bold uppercase tracking-wider text-champagne-muted">
                <BookOpen className="w-4 h-4 text-flame" />
                <span>Degree Program Details</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-champagne-muted/80 block font-medium">Program Code</span>
                  <span className="text-champagne font-semibold">{student.program?.code || '—'}</span>
                </div>
                <div>
                  <span className="text-champagne-muted/80 block font-medium">Department</span>
                  <span className="text-champagne font-semibold">
                    {student.program?.department || 'Academic Affairs'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-champagne-muted/80 block font-medium">Degree Name</span>
                  <span className="text-champagne font-medium">
                    {student.program?.name || 'Unassigned'}
                  </span>
                </div>
                <div>
                  <span className="text-champagne-muted/80 block font-medium">Enrolled Sections</span>
                  <span className="text-champagne font-semibold">
                    {student._count?.enrollments ?? 0} course(s)
                  </span>
                </div>
                <div>
                  <span className="text-champagne-muted/80 block font-medium">Admission Date</span>
                  <span className="text-champagne font-medium">
                    {formatDate(student.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-maroon-dark/60 rounded-xl border border-garnet/30 p-4 space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-garnet/20 text-xs font-bold uppercase tracking-wider text-champagne-muted">
                <User className="w-4 h-4 text-flame" />
                <span>Contact & Personal Details</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="col-span-2">
                  <span className="text-champagne-muted/80 block font-medium flex items-center gap-1">
                    <Mail className="w-3 h-3 text-champagne-muted" /> Email Address
                  </span>
                  <span className="text-champagne font-medium">{student.email}</span>
                </div>
                <div>
                  <span className="text-champagne-muted/80 block font-medium flex items-center gap-1">
                    <Phone className="w-3 h-3 text-champagne-muted" /> Contact Number
                  </span>
                  <span className="text-champagne font-medium">
                    {student.contactNumber || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-champagne-muted/80 block font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-champagne-muted" /> Date of Birth
                  </span>
                  <span className="text-champagne font-medium">
                    {formatDate(student.dateOfBirth)}
                  </span>
                </div>
                <div>
                  <span className="text-champagne-muted/80 block font-medium">Gender Identity</span>
                  <span className="text-champagne font-medium">
                    {student.gender || 'Not specified'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-champagne-muted/80 block font-medium flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-champagne-muted" /> Residential Address
                  </span>
                  <span className="text-champagne font-medium">
                    {student.address || 'Not provided'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Academic Record & History Summary */}
          <div className="bg-maroon-dark/60 rounded-xl border border-garnet/30 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-garnet/20">
              <div className="flex items-center gap-2 text-sm font-bold text-champagne-light">
                <Award className="w-4 h-4 text-flame" />
                <span>Academic Record & GPA Summary</span>
              </div>
              {academicRecord?.summary?.academicStanding && (
                <StatusBadge
                  status={academicRecord.summary.academicStanding}
                  size="sm"
                />
              )}
            </div>

            {isRecordLoading ? (
              <div className="space-y-3 py-4 animate-pulse">
                <div className="h-16 bg-maroon-dark/50 rounded-xl border border-garnet/20" />
                <div className="h-28 bg-maroon-dark/50 rounded-xl border border-garnet/20" />
              </div>
            ) : academicRecord ? (
              <div className="space-y-5">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-rose-50 dark:bg-gradient-to-br dark:from-garnet/40 dark:to-maroon-dark rounded-xl border border-rose-200 dark:border-flame/40 shadow-xs">
                    <span className="text-[11px] font-semibold text-rose-800 dark:text-flame block uppercase">
                      Cumulative GPA
                    </span>
                    <span className="text-xl font-bold text-rose-950 dark:text-champagne-light">
                      {academicRecord.summary?.cumulativeGpa !== null &&
                      academicRecord.summary?.cumulativeGpa !== undefined
                        ? academicRecord.summary.cumulativeGpa.toFixed(2)
                        : 'N/A'}
                    </span>
                  </div>

                  <div className="p-3 bg-canvas-surface/80 rounded-xl border border-garnet/30">
                    <span className="text-[11px] font-semibold text-champagne-muted block uppercase">
                      Credits Attempted
                    </span>
                    <span className="text-xl font-bold text-champagne-light">
                      {academicRecord.summary?.totalCreditsAttempted ?? 0}
                    </span>
                  </div>

                  <div className="p-3 bg-canvas-surface/80 rounded-xl border border-garnet/30">
                    <span className="text-[11px] font-semibold text-champagne-muted block uppercase">
                      Credits Earned
                    </span>
                    <span className="text-xl font-bold text-champagne-light">
                      {academicRecord.summary?.totalCreditsEarned ?? 0}
                    </span>
                  </div>

                  <div className="p-3 bg-canvas-surface/80 rounded-xl border border-garnet/30">
                    <span className="text-[11px] font-semibold text-champagne-muted block uppercase">
                      Terms Enrolled
                    </span>
                    <span className="text-xl font-bold text-champagne-light">
                      {academicRecord.terms?.length ?? 0}
                    </span>
                  </div>
                </div>

                {/* Term-by-Term Course Breakdown */}
                {academicRecord.terms && academicRecord.terms.length > 0 ? (
                  <div className="space-y-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-champagne-muted block">
                      Enrolled Terms & Completed Coursework
                    </span>
                    {academicRecord.terms.map((term) => (
                      <div
                        key={term.termId}
                        className="border border-garnet/30 rounded-xl overflow-hidden bg-canvas-surface/40"
                      >
                        {/* Term Header */}
                        <div className="px-4 py-3 bg-maroon-dark/90 border-b border-garnet/30 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-champagne-light">
                              {term.termName} ({term.termCode})
                            </span>
                            <span className="text-[11px] text-champagne-muted">
                              A.Y. {term.academicYear} • {term.semester} Semester
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs font-medium text-champagne">
                            <span>
                              Term GPA:{' '}
                              <strong className="text-flame font-bold">
                                {term.termGpa !== null && term.termGpa !== undefined
                                  ? term.termGpa.toFixed(2)
                                  : '—'}
                              </strong>
                            </span>
                            <span>•</span>
                            <span>
                              Earned Units: <strong className="text-champagne font-bold">{term.termCreditsEarned}</strong> /{' '}
                              {term.termCreditsAttempted}
                            </span>
                          </div>
                        </div>

                        {/* Courses Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-garnet/30 bg-maroon-dark text-champagne-muted font-semibold uppercase">
                                <th className="py-2.5 px-3">Course</th>
                                <th className="py-2.5 px-3">Section</th>
                                <th className="py-2.5 px-3 text-center">Units</th>
                                <th className="py-2.5 px-3 text-center">Numeric Grade</th>
                                <th className="py-2.5 px-3 text-center">Remarks</th>
                                <th className="py-2.5 px-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-garnet/20 bg-canvas-surface/70 text-champagne">
                              {term.courses.map((course, cIdx) => (
                                <tr key={cIdx} className="hover:bg-maroon-dark/50 transition-colors">
                                  <td className="py-2 px-3 font-semibold text-champagne">
                                    {course.courseCode}{' '}
                                    <span className="font-normal text-champagne-muted">
                                      — {course.courseTitle}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 font-mono text-champagne-muted">{course.section}</td>
                                  <td className="py-2 px-3 text-center font-medium">
                                    {course.credits}
                                  </td>
                                  <td className="py-2 px-3 text-center font-bold text-champagne-light">
                                    {course.numericGrade !== null &&
                                    course.numericGrade !== undefined
                                      ? course.numericGrade.toFixed(2)
                                      : '—'}
                                  </td>
                                  <td className="py-2 px-3 text-center">
                                    {course.remarks || '—'}
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    <StatusBadge status={course.status} size="sm" />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-champagne-muted bg-canvas-surface/50 rounded-xl border border-dashed border-garnet/40">
                    <Layers className="w-6 h-6 text-garnet mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-champagne">No Course Enrollments</p>
                    <p className="text-[11px] text-champagne-muted mt-0.5">
                      This student has not been enrolled in any course offerings yet.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-champagne-muted bg-canvas-surface/50 rounded-xl border border-dashed border-garnet/40">
                <Clock className="w-6 h-6 text-garnet mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-champagne">No Academic Record</p>
                <p className="text-[11px] text-champagne-muted mt-0.5">
                  Academic history will be automatically compiled as enrollment and grade records
                  are finalized.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
