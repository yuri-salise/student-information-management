import type { FC, ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Notice, PageHeader, StatusBadge } from '../../components/ui';
import { formatMoment, gradeText } from '../../utils';
import { StudentSearchSelect } from '../students/StudentSearchSelect';
import { useAcademicRecord } from './useAcademicRecord';
import {
  resolveGradeStatus,
  type AcademicRecord,
  type AcademicRecordCourse,
  type AcademicRecordTerm,
} from '../../types';

const Figure = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="text-muted">{label}</dt>
    <dd className="mt-0.5 text-lg font-semibold tabular-nums">{children}</dd>
  </div>
);

const courseGrade = (c: AcademicRecordCourse) =>
  c.numericGrade === null
    ? undefined
    : gradeText({ numericGrade: c.numericGrade, remarks: c.remarks });

const courseResult = (c: AcademicRecordCourse) =>
  c.status === 'DROPPED'
    ? 'DROPPED'
    : c.numericGrade === null
      ? 'PENDING'
      : resolveGradeStatus(c.remarks, c.numericGrade);

const Term: FC<{ term: AcademicRecordTerm }> = ({ term }) => (
  <section className="border-t border-line print:break-inside-avoid">
    <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 pt-5 pb-2 sm:px-6">
      <h2 className="text-base font-semibold">{term.termName}</h2>
      <p className="text-muted tabular-nums">
        {term.termCreditsEarned} of {term.termCreditsAttempted} units earned, average{' '}
        <span className="font-medium text-ink">{term.termGpa?.toFixed(2) ?? 'not yet'}</span>
      </p>
    </header>
    <div className="overflow-x-auto px-0 pb-3 sm:px-2">
      <table className="data-table stack w-full text-left">
        <caption className="sr-only">Classes in {term.termName}</caption>
        <thead className="text-muted">
          <tr>
            <th scope="col" className="font-medium">
              Course
            </th>
            <th scope="col" className="w-28 font-medium">
              Section
            </th>
            <th scope="col" className="w-20 text-right font-medium">
              Units
            </th>
            <th scope="col" className="w-24 text-right font-medium">
              Grade
            </th>
            <th scope="col" className="w-20 font-medium">
              Letter
            </th>
            <th scope="col" className="w-36 font-medium">
              Result
            </th>
          </tr>
        </thead>
        <tbody>
          {term.courses.map((c) => (
            <tr key={`${c.courseCode} ${c.section}`} className="border-t border-line">
              <td className="cell-title">
                <div className="flex gap-3">
                  <span className="w-17 shrink-0 text-muted">{c.courseCode}</span>
                  <span className="font-medium">{c.courseTitle}</span>
                </div>
              </td>
              <td data-label="Section">{c.section}</td>
              <td data-label="Units" className="text-right tabular-nums">
                {c.credits}
              </td>
              <td data-label="Grade" className="text-right font-medium tabular-nums">
                {courseGrade(c) ?? <span className="font-normal text-muted">Not yet</span>}
              </td>
              <td data-label="Letter">
                {c.letterGrade ?? <span className="text-muted">None</span>}
              </td>
              <td data-label="Result">
                <StatusBadge status={courseResult(c)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const RecordSheet: FC<{ record: AcademicRecord }> = ({ record }) => (
  <article className="rounded-lg border border-line bg-surface print:border-0">
    <header className="px-4 py-5 sm:px-6">
      <p className="text-xl font-semibold tracking-tight">{record.fullName}</p>
      <p className="mt-0.5 text-muted">
        {record.studentNumber}, {record.programName}, year {record.yearLevel}
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Figure label="Grade average">
          {record.summary.cumulativeGpa?.toFixed(2) ?? 'No grades yet'}
        </Figure>
        <Figure label="Units earned">{record.summary.totalCreditsEarned}</Figure>
        <Figure label="Units taken">{record.summary.totalCreditsAttempted}</Figure>
        <Figure label="Standing">{record.summary.academicStanding}</Figure>
      </dl>
    </header>
    {record.terms.length === 0 && (
      <p className="border-t border-line px-6 py-10 text-center text-muted">
        No classes on this record yet
      </p>
    )}
    {/* The API lists terms oldest first; the present one is what people come to see */}
    {[...record.terms].reverse().map((term) => (
      <Term key={term.termId} term={term} />
    ))}
    <p className="hidden border-t border-line px-6 py-3 text-xs text-muted print:block">
      Printed from SIMS on {formatMoment(new Date().toISOString())}. Grades run from 1.00, the highest,
      to 5.00. 3.00 is the lowest pass.
    </p>
  </article>
);

export const AcademicRecordPage: FC = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const isStudent = user?.role === 'STUDENT';
  // A student's own id always wins over the address bar; the API checks it again
  const studentId = isStudent ? (user.student?.id ?? '') : (params.get('studentId') ?? '');
  const { data: record, isLoading, error, refetch } = useAcademicRecord(studentId);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isStudent ? 'Your academic record' : 'Academic record'}
        actions={
          record && (
            <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
              Print
            </Button>
          )
        }
      />
      {!isStudent && (
        <div className="max-w-md print:hidden">
          <StudentSearchSelect
            label="Student"
            required
            value={studentId}
            onChange={(id) => setParams(id ? { studentId: id } : {})}
          />
        </div>
      )}
      {error ? (
        <Notice
          tone="bad"
          title="This record could not be loaded"
          action={
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          }
        >
          {error.message}
        </Notice>
      ) : isLoading ? (
        <p className="text-muted">Loading the record</p>
      ) : record ? (
        <RecordSheet record={record} />
      ) : (
        <Notice>
          {isStudent
            ? "This login is not linked to a student record. Ask the registrar's office to link it."
            : 'Choose a student to open their record.'}
        </Notice>
      )}
    </div>
  );
};
