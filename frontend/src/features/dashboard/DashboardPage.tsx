import { useState, type FC, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Notice, PageHeader } from '../../components/ui';
import { DataTable, Meter, type ColumnDef } from '../../components/data';
import { useCurrentTerm } from '../terms/useTerms';
import { useOfferings } from '../offerings/useOfferings';
import { useStudents } from '../students/useStudents';
import { useEnrollments } from '../enrollments/useEnrollments';
import { useAcademicRecord } from '../academic-record/useAcademicRecord';
import {
  MANAGER_ROLES,
  type AcademicTerm,
  type CourseOffering,
  type Enrollment,
} from '../../types';
import { count, fullName, gradeText, termTiming } from '../../utils';
import { findAttention, ungraded } from './attention';

const SHOWN = 8;

const SectionName = ({ section, to }: { section: CourseOffering; to: string }) => (
  <>
    <Link to={to} className="record-link">
      {section.course.code} {section.section}
    </Link>
    <span className="block text-muted">{section.course.title}</span>
  </>
);

const sectionLink = (s: CourseOffering) => `/grades?section=${s.id}`;

const progressColumn: ColumnDef<CourseOffering> = {
  id: 'progress',
  header: 'Graded',
  cell: (s) => (
    <Meter
      value={s.gradedCount ?? 0}
      max={s.enrolledCount}
      label={`Grades entered for ${s.course.code} ${s.section}`}
    />
  ),
};

const missingColumn: ColumnDef<CourseOffering> = {
  id: 'missing',
  header: 'Missing',
  align: 'right',
  cell: (s) => <span className={ungraded(s) ? 'font-medium' : 'text-muted'}>{ungraded(s)}</span>,
};

const Task = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line px-4 py-4 first:border-t-0">
    <h2 className="font-semibold">{title}</h2>
    {children}
  </section>
);

const SectionTasks = ({
  sections,
  action,
  describe,
}: {
  sections: CourseOffering[];
  action: string;
  describe: (s: CourseOffering) => string;
}) => (
  <ul className="mt-2 space-y-2">
    {sections.map((s) => (
      <li key={s.id} className="flex items-baseline justify-between gap-3">
        <span className="min-w-0">
          {s.course.code} {s.section}
          <span className="block text-muted">{describe(s)}</span>
        </span>
        <Link
          to={`/offerings?search=${encodeURIComponent(s.course.code)}`}
          className="shrink-0 font-medium text-accent-text hover:underline"
          aria-label={`${action} ${s.course.code} ${s.section}`}
        >
          {action}
        </Link>
      </li>
    ))}
  </ul>
);

const ManagerDashboard: FC<{ term: AcademicTerm }> = ({ term }) => {
  const [showAll, setShowAll] = useState(false);
  const offerings = useOfferings({ termId: term.id, limit: 100 });
  const withoutLogin = useStudents({ portalLogin: 'no', status: 'ACTIVE', limit: 1 });

  const sections = offerings.data?.data ?? [];
  const { missingGrades, missingGradeCount, unassigned, full } = findAttention(sections);
  const loginCount = withoutLogin.data?.meta.total ?? 0;
  const nothingElse =
    !!offerings.data && !!withoutLogin.data && unassigned.length + full.length + loginCount === 0;

  return (
    <>
      <PageHeader
        title="What needs attention"
        description={
          offerings.data &&
          (missingGradeCount > 0
            ? `${count(missingGradeCount, 'grade')} still missing in ${missingGrades.length} of ${count(sections.length, 'section')}. The semester ${termTiming(term)}.`
            : `Every grade is in. The semester ${termTiming(term)}.`)
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <DataTable
            caption="Sections with missing grades"
            data={showAll ? missingGrades : missingGrades.slice(0, SHOWN)}
            columns={[
              {
                id: 'section',
                header: 'Section',
                cell: (s) => <SectionName section={s} to={sectionLink(s)} />,
              },
              {
                id: 'instructor',
                header: 'Instructor',
                cell: (s) =>
                  fullName(s.instructor) || <span className="text-warn">Not assigned</span>,
              },
              progressColumn,
              missingColumn,
            ]}
            isLoading={offerings.isLoading}
            error={offerings.error}
            onRetry={offerings.refetch}
            emptyMessage="No grades are missing"
            emptyDescription="Every enrolled student in this semester has a grade."
          />
          {missingGrades.length > SHOWN && (
            <Button
              variant="ghost"
              className="mt-2"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Show fewer' : `Show all ${missingGrades.length} sections`}
            </Button>
          )}
        </div>

        <div className="rounded-lg border border-line bg-surface">
          {unassigned.length > 0 && (
            <Task title="No instructor assigned">
              <SectionTasks
                sections={unassigned}
                action="Assign"
                describe={(s) => count(s.enrolledCount, 'student')}
              />
            </Task>
          )}
          {full.length > 0 && (
            <Task title="No seats left">
              <SectionTasks
                sections={full}
                action="Review"
                describe={(s) => `${s.enrolledCount} of ${s.capacity} seats taken`}
              />
            </Task>
          )}
          {loginCount > 0 && (
            <Task title="Students without a login">
              <p className="mt-1 text-muted">
                {count(loginCount, 'active student')} cannot see their own record yet.
              </p>
              <Link
                to="/students?login=no"
                className="mt-2 inline-block font-medium text-accent-text hover:underline"
              >
                Create logins
              </Link>
            </Task>
          )}
          {withoutLogin.isError && (
            <Task title="Student logins">
              <p className="mt-1 text-bad">Could not check for students without a login.</p>
            </Task>
          )}
          {nothingElse && (
            <Task title="Sections and logins">
              <p className="mt-1 text-muted">
                Every section has an instructor and free seats, and every student has a login.
              </p>
            </Task>
          )}
          {(offerings.isLoading || withoutLogin.isLoading) && (
            <p className="px-4 py-4 text-muted">Checking sections</p>
          )}
        </div>
      </div>
    </>
  );
};

const InstructorDashboard: FC<{ term: AcademicTerm; userId: string }> = ({ term, userId }) => {
  const { data, isLoading, error, refetch } = useOfferings({
    termId: term.id,
    instructorId: userId,
    sortBy: 'course',
    sortOrder: 'asc',
    limit: 100,
  });
  const sections = data?.data ?? [];
  const { missingGradeCount, missingGrades } = findAttention(sections);

  return (
    <>
      <PageHeader
        title="Your sections"
        description={
          sections.length > 0 &&
          (missingGradeCount > 0
            ? `${count(missingGradeCount, 'grade')} left to enter in ${count(missingGrades.length, 'section')}. The semester ${termTiming(term)}.`
            : 'All your grades are in.')
        }
      />
      <DataTable
        caption="Your sections this semester"
        data={sections}
        columns={[
          {
            id: 'section',
            header: 'Section',
            cell: (s) => <SectionName section={s} to={sectionLink(s)} />,
          },
          { id: 'schedule', header: 'Schedule', cell: (s) => s.schedule || 'Not set' },
          { id: 'room', header: 'Room', cell: (s) => s.room || 'Not set' },
          progressColumn,
          missingColumn,
        ]}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No sections this semester"
        emptyDescription="The registrar assigns sections. Ask them if you expected one here."
      />
    </>
  );
};

const Figure = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 border-t border-line px-4 py-2.5">
    <dt className="text-muted">{label}</dt>
    <dd className="text-right font-medium tabular-nums">{value}</dd>
  </div>
);

const classColumns: ColumnDef<Enrollment>[] = [
  {
    id: 'class',
    header: 'Class',
    cell: ({ courseOffering: o }) => (
      <>
        <span className="font-medium">{o.course.title}</span>
        <span className="block text-muted">
          {o.course.code} {o.section}, {count(o.course.credits, 'unit')}
        </span>
      </>
    ),
  },
  {
    id: 'schedule',
    header: 'Schedule',
    cell: ({ courseOffering: o }) => o.schedule || 'Not set',
  },
  { id: 'room', header: 'Room', cell: ({ courseOffering: o }) => o.room || 'Not set' },
  {
    id: 'instructor',
    header: 'Instructor',
    cell: ({ courseOffering: o }) => fullName(o.instructor) || 'Not assigned',
  },
  {
    id: 'grade',
    header: 'Grade',
    align: 'right',
    cell: (e) => (
      <span className={e.grade ? 'font-medium' : 'text-muted'}>
        {gradeText(e.grade) ?? 'Not yet'}
      </span>
    ),
  },
];

const StudentDashboard: FC<{ term: AcademicTerm; studentId: string }> = ({ term, studentId }) => {
  const enrollments = useEnrollments({ termId: term.id, limit: 50 });
  const record = useAcademicRecord(studentId);
  const classes = (enrollments.data?.data ?? []).filter((e) => e.status !== 'DROPPED');
  const units = classes.reduce((sum, e) => sum + e.courseOffering.course.credits, 0);
  const summary = record.data?.summary;

  return (
    <>
      <PageHeader
        title="Your semester"
        description={
          enrollments.data &&
          `${count(classes.length, 'class', 'classes')}, ${count(units, 'unit')}. The semester ${termTiming(term)}.`
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <DataTable
          caption="Your classes this semester"
          data={classes}
          columns={classColumns}
          isLoading={enrollments.isLoading}
          error={enrollments.error}
          onRetry={enrollments.refetch}
          emptyMessage="You have no classes this semester"
          emptyDescription={
            <Link to="/enrollments" className="font-medium text-accent-text underline">
              Choose your classes
            </Link>
          }
        />
        <section className="rounded-lg border border-line bg-surface pb-1">
          <h2 className="px-4 pt-4 pb-3 font-semibold">Academic record</h2>
          {summary ? (
            <dl>
              <Figure
                label="Grade average"
                value={summary.cumulativeGpa?.toFixed(2) ?? 'No grades yet'}
              />
              <Figure label="Units earned" value={summary.totalCreditsEarned} />
              <Figure label="Standing" value={summary.academicStanding} />
              <div className="border-t border-line px-4 py-3">
                <Link
                  to="/academic-record"
                  className="font-medium text-accent-text hover:underline"
                >
                  Open your full record
                </Link>
              </div>
            </dl>
          ) : (
            <p className={`px-4 pb-4 ${record.isError ? 'text-bad' : 'text-muted'}`}>
              {record.isError ? record.error.message : 'Loading your record'}
            </p>
          )}
        </section>
      </div>
    </>
  );
};

export const DashboardPage: FC = () => {
  const { user } = useAuth();
  const { data: term, isLoading, error, refetch } = useCurrentTerm();
  if (!user) return null;

  const isManager = MANAGER_ROLES.includes(user.role);

  if (!term) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" />
        {isLoading ? (
          <p className="text-muted">Loading the current semester</p>
        ) : error ? (
          <Notice
            tone="bad"
            title="The current semester could not be loaded"
            action={
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Try again
              </Button>
            }
          >
            {error.message}
          </Notice>
        ) : (
          <Notice title="No semester is marked as current">
            {isManager ? (
              <Link to="/terms" className="font-medium underline">
                Choose the current term
              </Link>
            ) : (
              'The registrar has not opened one yet.'
            )}
          </Notice>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isManager ? (
        <ManagerDashboard term={term} />
      ) : user.role === 'INSTRUCTOR' ? (
        <InstructorDashboard term={term} userId={user.id} />
      ) : user.student ? (
        <StudentDashboard term={term} studentId={user.student.id} />
      ) : (
        <Notice tone="warn" title="This login is not linked to a student record">
          Ask the registrar&rsquo;s office to link it.
        </Notice>
      )}
    </div>
  );
};
