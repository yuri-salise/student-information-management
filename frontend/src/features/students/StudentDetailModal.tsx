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
            <div className="w-16 h-16 rounded-2xl bg-slate-200" />
            <div className="space-y-2 flex-1">
              <div className="h-6 bg-slate-200 rounded w-1/3" />
              <div className="h-4 bg-slate-100 rounded w-1/4" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-24 bg-slate-100 rounded-xl" />
            <div className="h-24 bg-slate-100 rounded-xl" />
            <div className="h-24 bg-slate-100 rounded-xl" />
          </div>
        </div>
      ) : isStudentError || !student ? (
        <div className="p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-3 text-rose-600">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Student Record Not Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Unable to retrieve the requested student details. The record may have been deleted or
            you do not have permission to access it.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Header Profile Summary */}
          <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-sm">
                {student.firstName?.[0] ?? ''}
                {student.lastName?.[0] ?? ''}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    {student.firstName} {student.lastName}
                  </h3>
                  <StatusBadge status={student.status} size="sm" />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1.5 font-medium">
                  <span className="font-mono text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                    ID: {student.studentNumber}
                  </span>
                  <span>•</span>
                  <span>Year Level: {student.yearLevel}</span>
                  {student.program && (
                    <>
                      <span>•</span>
                      <span className="text-indigo-700 font-semibold">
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
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <span>Degree Program Details</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Program Code</span>
                  <span className="text-slate-900 font-semibold">{student.program?.code || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Department</span>
                  <span className="text-slate-900 font-semibold">
                    {student.program?.department || 'Academic Affairs'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 block font-medium">Degree Name</span>
                  <span className="text-slate-900 font-medium">
                    {student.program?.name || 'Unassigned'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Enrolled Sections</span>
                  <span className="text-slate-900 font-semibold">
                    {student._count?.enrollments ?? 0} course(s)
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Admission Date</span>
                  <span className="text-slate-900 font-medium">
                    {formatDate(student.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
                <User className="w-4 h-4 text-indigo-600" />
                <span>Contact & Personal Details</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="col-span-2">
                  <span className="text-slate-400 block font-medium flex items-center gap-1">
                    <Mail className="w-3 h-3" /> Email Address
                  </span>
                  <span className="text-slate-900 font-medium">{student.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Contact Number
                  </span>
                  <span className="text-slate-900 font-medium">
                    {student.contactNumber || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Date of Birth
                  </span>
                  <span className="text-slate-900 font-medium">
                    {formatDate(student.dateOfBirth)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Gender Identity</span>
                  <span className="text-slate-900 font-medium">
                    {student.gender || 'Not specified'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 block font-medium flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Residential Address
                  </span>
                  <span className="text-slate-900 font-medium">
                    {student.address || 'Not provided'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Academic Record & History Summary */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Award className="w-4 h-4 text-indigo-600" />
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
                <div className="h-16 bg-slate-100 rounded-xl" />
                <div className="h-28 bg-slate-100 rounded-xl" />
              </div>
            ) : academicRecord ? (
              <div className="space-y-5">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100">
                    <span className="text-[11px] font-semibold text-indigo-600 block uppercase">
                      Cumulative GPA
                    </span>
                    <span className="text-xl font-bold text-indigo-950">
                      {academicRecord.summary?.cumulativeGpa !== null &&
                      academicRecord.summary?.cumulativeGpa !== undefined
                        ? academicRecord.summary.cumulativeGpa.toFixed(2)
                        : 'N/A'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                    <span className="text-[11px] font-semibold text-slate-500 block uppercase">
                      Credits Attempted
                    </span>
                    <span className="text-xl font-bold text-slate-900">
                      {academicRecord.summary?.totalCreditsAttempted ?? 0}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                    <span className="text-[11px] font-semibold text-slate-500 block uppercase">
                      Credits Earned
                    </span>
                    <span className="text-xl font-bold text-slate-900">
                      {academicRecord.summary?.totalCreditsEarned ?? 0}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                    <span className="text-[11px] font-semibold text-slate-500 block uppercase">
                      Terms Enrolled
                    </span>
                    <span className="text-xl font-bold text-slate-900">
                      {academicRecord.terms?.length ?? 0}
                    </span>
                  </div>
                </div>

                {/* Term-by-Term Course Breakdown */}
                {academicRecord.terms && academicRecord.terms.length > 0 ? (
                  <div className="space-y-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                      Enrolled Terms & Completed Coursework
                    </span>
                    {academicRecord.terms.map((term) => (
                      <div
                        key={term.termId}
                        className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40"
                      >
                        {/* Term Header */}
                        <div className="px-4 py-3 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {term.termName} ({term.termCode})
                            </span>
                            <span className="text-[11px] text-slate-500">
                              A.Y. {term.academicYear} • {term.semester} Semester
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs font-medium text-slate-700">
                            <span>
                              Term GPA:{' '}
                              <strong className="text-indigo-700">
                                {term.termGpa !== null && term.termGpa !== undefined
                                  ? term.termGpa.toFixed(2)
                                  : '—'}
                              </strong>
                            </span>
                            <span>•</span>
                            <span>
                              Earned Units: <strong>{term.termCreditsEarned}</strong> /{' '}
                              {term.termCreditsAttempted}
                            </span>
                          </div>
                        </div>

                        {/* Courses Table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-slate-200 bg-white text-slate-500 font-semibold uppercase">
                                <th className="py-2.5 px-3">Course</th>
                                <th className="py-2.5 px-3">Section</th>
                                <th className="py-2.5 px-3 text-center">Units</th>
                                <th className="py-2.5 px-3 text-center">Numeric Grade</th>
                                <th className="py-2.5 px-3 text-center">Remarks</th>
                                <th className="py-2.5 px-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                              {term.courses.map((course, cIdx) => (
                                <tr key={cIdx} className="hover:bg-slate-50/80">
                                  <td className="py-2 px-3 font-semibold text-slate-900">
                                    {course.courseCode}{' '}
                                    <span className="font-normal text-slate-500">
                                      — {course.courseTitle}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 font-mono">{course.section}</td>
                                  <td className="py-2 px-3 text-center font-medium">
                                    {course.credits}
                                  </td>
                                  <td className="py-2 px-3 text-center font-bold">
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
                  <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Layers className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-slate-700">No Course Enrollments</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      This student has not been enrolled in any course offerings yet.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Clock className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-slate-700">No Academic Record</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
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
