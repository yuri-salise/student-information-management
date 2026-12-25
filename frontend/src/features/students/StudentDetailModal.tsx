import type { FC, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Modal, Notice, StatusBadge } from '../../components/ui';
import { formatDay, formatMoment, fullName } from '../../utils';
import { useAcademicRecord } from '../academic-record/useAcademicRecord';
import { useStudent } from './useStudents';
import { RECORD_ROLES, type Student } from '../../types';

export interface StudentDetailModalProps {
  studentId: string;
  onClose: () => void;
  onEdit?: (student: Student) => void;
}

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="text-muted">{label}</dt>
    <dd className="mt-0.5 break-words">{children}</dd>
  </div>
);

const RecordSummary: FC<{ studentId: string }> = ({ studentId }) => {
  const { data, error, isLoading } = useAcademicRecord(studentId);
  if (error) return <Notice tone="bad">{error.message}</Notice>;
  if (isLoading || !data) return <p className="text-muted">Loading the academic record</p>;

  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Detail label="Grade average">
        <span className="tabular-nums">
          {data.summary.cumulativeGpa?.toFixed(2) ?? 'No grades yet'}
        </span>
      </Detail>
      <Detail label="Units earned">
        <span className="tabular-nums">{data.summary.totalCreditsEarned}</span>
      </Detail>
      <Detail label="Standing">{data.summary.academicStanding}</Detail>
    </dl>
  );
};

export const StudentDetailModal: FC<StudentDetailModalProps> = ({ studentId, onClose, onEdit }) => {
  const { user } = useAuth();
  const { data: student, error } = useStudent(studentId);
  const canSeeRecord = !!user && RECORD_ROLES.includes(user.role);

  return (
    <Modal
      title={student ? fullName(student) : 'Student'}
      description={student?.studentNumber}
      size="lg"
      onClose={onClose}
      footer={
        student &&
        (onEdit || canSeeRecord) && (
          <>
            {onEdit && (
              <Button variant="outline" onClick={() => onEdit(student)}>
                Edit
              </Button>
            )}
            {canSeeRecord && (
              <Link
                to={`/academic-record?studentId=${student.id}`}
                className="inline-flex min-h-9.5 items-center rounded-md bg-accent px-3.5 font-medium text-white hover:bg-accent-hover"
              >
                Open academic record
              </Link>
            )}
          </>
        )
      }
    >
      {error ? (
        <Notice tone="bad" title="This student could not be loaded">
          {error.message}
        </Notice>
      ) : !student ? (
        <p className="text-muted">Loading</p>
      ) : (
        <div className="space-y-6">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Detail label="Program">
              {student.program ? `${student.program.name} (${student.program.code})` : 'None'}
            </Detail>
            <Detail label="Department">{student.program?.department || 'Not recorded'}</Detail>
            <Detail label="Year level">Year {student.yearLevel}</Detail>
            <Detail label="Status">
              <StatusBadge status={student.status} />
            </Detail>
            <Detail label="Email">{student.email}</Detail>
            <Detail label="Contact number">{student.contactNumber || 'Not recorded'}</Detail>
            <Detail label="Date of birth">
              {student.dateOfBirth ? formatDay(student.dateOfBirth) : 'Not recorded'}
            </Detail>
            <Detail label="On record since">
              {student.createdAt ? formatMoment(student.createdAt) : 'Not recorded'}
            </Detail>
            <Detail label="Gender">{student.gender || 'Not recorded'}</Detail>
            <div className="col-span-2">
              <Detail label="Address">{student.address || 'Not recorded'}</Detail>
            </div>
          </dl>
          {canSeeRecord && (
            <section className="border-t border-line pt-5">
              <h3 className="mb-3 font-semibold">Academic record</h3>
              <RecordSummary studentId={student.id} />
            </section>
          )}
        </div>
      )}
    </Modal>
  );
};
