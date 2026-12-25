import { useState, type FC } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, Meter, type ColumnDef } from '../../components/data';
import { Button, Notice, PageHeader, Select, StatusBadge } from '../../components/ui';
import { useListState } from '../../hooks/useListState';
import { formatDay, fullName, gradeText, listName } from '../../utils';
import { TermSelect } from '../terms/TermSelect';
import { useCurrentTerm } from '../terms/useTerms';
import { useOffering, useOfferings } from '../offerings/useOfferings';
import { StudentSearchSelect } from '../students/StudentSearchSelect';
import { useGrades } from './useGrades';
import { GradeEntryModal, type GradeTarget } from './GradeEntryModal';
import {
  MANAGER_ROLES,
  resolveGradeStatus,
  type Grade,
  type OfferingRosterItem,
} from '../../types';

const NotYet = () => <span className="text-muted">Not yet</span>;

/** One section's class list, for entering grades. */
const GradeSheet: FC<{ sectionId: string; onSelect: (id: string) => void }> = ({
  sectionId,
  onSelect,
}) => {
  const { user } = useAuth();
  const currentTerm = useCurrentTerm();
  const { data: section, isLoading, error, refetch } = useOffering(sectionId);
  const [chosenTerm, setChosenTerm] = useState<string | null>(null);
  const termId = chosenTerm ?? section?.termId ?? currentTerm.data?.id ?? '';
  const sections = useOfferings(
    {
      termId: termId || undefined,
      instructorId: user?.role === 'INSTRUCTOR' ? user.id : undefined,
      sortBy: 'course',
      sortOrder: 'asc',
      limit: 100,
    },
    !currentTerm.isLoading && (!sectionId || !isLoading),
  );
  const [target, setTarget] = useState<GradeTarget | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const options = sections.data?.data ?? [];
  const roster = (section?.enrollments ?? [])
    .filter((e) => e.status !== 'DROPPED')
    .sort((a, b) => listName(a.student).localeCompare(listName(b.student)));
  const graded = roster.filter((e) => e.grade).length;
  const className = section ? `${section.course.code} ${section.section}` : '';

  const columns: ColumnDef<OfferingRosterItem>[] = [
    {
      id: 'student',
      header: 'Student',
      cell: (e) => <span className="font-medium">{listName(e.student)}</span>,
    },
    {
      id: 'number',
      header: 'Number',
      className: 'whitespace-nowrap tabular-nums',
      cell: (e) => e.student.studentNumber,
    },
    {
      id: 'grade',
      header: 'Grade',
      align: 'right',
      cell: (e) =>
        e.grade ? <span className="font-medium">{gradeText(e.grade)}</span> : <NotYet />,
    },
    {
      id: 'letter',
      header: 'Letter',
      cell: (e) => e.grade?.letterGrade || <span className="text-muted">None</span>,
    },
    {
      id: 'result',
      header: 'Result',
      cell: (e) => (
        <StatusBadge
          status={
            e.grade ? resolveGradeStatus(e.grade.remarks, e.grade.numericGrade) : 'PENDING'
          }
        />
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (e) => (
        <Button
          variant={e.grade ? 'ghost' : 'outline'}
          size="sm"
          aria-label={`${e.grade ? 'Change' : 'Enter'} grade for ${fullName(e.student)}`}
          onClick={() =>
            setTarget({ enrollmentId: e.id, student: e.student, className, grade: e.grade })
          }
        >
          {e.grade ? 'Change' : 'Enter grade'}
        </Button>
      ),
    },
  ];

  return (
    <>
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}
      <DataTable
        caption={section ? `Grade sheet for ${className}` : 'Grade sheet'}
        data={roster}
        columns={columns}
        isLoading={!!sectionId && isLoading}
        error={sectionId ? error : sections.error}
        onRetry={sectionId ? refetch : sections.refetch}
        emptyMessage={
          sectionId
            ? 'Nobody is enrolled in this section'
            : options.length > 0 || sections.isLoading
              ? 'Choose a section to see its class list'
              : 'No sections in this term'
        }
        toolbar={
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid flex-1 gap-2 sm:grid-cols-2 lg:max-w-2xl">
              <TermSelect
                value={termId}
                onChange={(id) => {
                  setChosenTerm(id);
                  onSelect('');
                }}
              />
              <Select
                aria-label="Section"
                value={sectionId}
                onChange={(e) => {
                  setSaved(null);
                  onSelect(e.target.value);
                }}
              >
                <option value="">Choose a section</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.course.code} {o.section}, {o.course.title}
                  </option>
                ))}
              </Select>
            </div>
            {section && (
              <div className="flex items-center gap-5">
                <span className="text-muted">
                  {[section.schedule, section.room].filter(Boolean).join(', ')}
                </span>
                <Meter
                  value={graded}
                  max={roster.length}
                  label={`Grades entered for ${className}`}
                  note="graded"
                />
              </div>
            )}
          </div>
        }
      />
      {target && (
        <GradeEntryModal target={target} onClose={() => setTarget(null)} onSaved={setSaved} />
      )}
    </>
  );
};

/** Every recorded grade the signed-in person may see. */
const GradeList: FC = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const canManage = !!user && MANAGER_ROLES.includes(user.role);
  const list = useListState({ sortBy: 'submittedAt', sortOrder: 'desc' });
  const [termId, setTermId] = useState('');
  const [studentId, setStudentId] = useState('');
  const { search: _, ...query } = list.query;
  const { data, isLoading, error, refetch } = useGrades({
    ...query,
    termId: termId || undefined,
    studentId: studentId || undefined,
  });

  const course: ColumnDef<Grade> = {
    id: 'course',
    header: 'Class',
    cell: (g) => {
      const o = g.enrollment?.courseOffering;
      return (
        <>
          <span className={isStudent ? 'font-medium' : ''}>{o?.course.title}</span>
          <span className="block text-muted">
            {o?.course.code} {o?.section}
          </span>
        </>
      );
    },
  };
  const columns: ColumnDef<Grade>[] = [
    ...(isStudent
      ? [course]
      : [
          {
            id: 'student',
            header: 'Student',
            cell: (g: Grade) => (
              <>
                <span className="font-medium">{listName(g.enrollment?.student)}</span>
                <span className="block text-muted tabular-nums">
                  {g.enrollment?.student.studentNumber}
                </span>
              </>
            ),
          },
          course,
        ]),
    {
      id: 'term',
      header: 'Term',
      cell: (g) => g.enrollment?.courseOffering.term.name,
    },
    {
      id: 'grade',
      header: 'Grade',
      sortKey: 'numericGrade',
      align: 'right',
      cell: (g) => <span className="font-medium">{gradeText(g)}</span>,
    },
    {
      id: 'result',
      header: 'Result',
      cell: (g) => <StatusBadge status={resolveGradeStatus(g.remarks, g.numericGrade)} />,
    },
    {
      id: 'recorded',
      header: 'Recorded',
      sortKey: 'submittedAt',
      className: 'whitespace-nowrap',
      cell: (g) => formatDay(g.submittedAt),
    },
  ];

  return (
    <DataTable
      caption="Recorded grades"
      data={data?.data ?? []}
      columns={columns}
      {...list.sorting}
      isLoading={isLoading}
      error={error}
      onRetry={refetch}
      emptyMessage={termId || studentId ? 'No grades match these filters' : 'No grades yet'}
      pagination={data && { meta: data.meta, ...list.paging }}
      toolbar={
        <Filters>
          {canManage && (
            <div className="col-span-2 lg:w-80! lg:max-w-80!">
              <StudentSearchSelect
                value={studentId}
                onChange={(id) => {
                  setStudentId(id);
                  list.resetPage();
                }}
              />
            </div>
          )}
          <div className="col-span-2 lg:max-w-80!">
            <TermSelect
              value={termId}
              onChange={(id) => {
                setTermId(id);
                list.resetPage();
              }}
            />
          </div>
        </Filters>
      }
    />
  );
};

export const GradesPage: FC = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  if (user?.role === 'STUDENT') {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Your grades"
          description={
            <>
              Your average and standing are on your{' '}
              <Link to="/academic-record" className="font-medium text-accent-text underline">
                academic record
              </Link>
              .
            </>
          }
        />
        <GradeList />
      </div>
    );
  }

  const showAll = params.get('view') === 'all';
  const tabs = [
    { name: 'Grade sheet', selected: !showAll, open: () => setParams({}) },
    { name: 'All recorded grades', selected: showAll, open: () => setParams({ view: 'all' }) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Grades" />
      <div className="flex gap-6 border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab.name}
            type="button"
            aria-pressed={tab.selected}
            onClick={tab.open}
            className={`-mb-px border-b-2 pb-2.5 ${
              tab.selected
                ? 'border-accent font-semibold'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>
      {showAll ? (
        <GradeList />
      ) : (
        <GradeSheet
          sectionId={params.get('section') ?? ''}
          onSelect={(id) => setParams(id ? { section: id } : {})}
        />
      )}
    </div>
  );
};
