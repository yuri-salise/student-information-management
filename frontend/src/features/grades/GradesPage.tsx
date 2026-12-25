import { useState, type FC } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, Meter, type ColumnDef } from '../../components/data';
import { Button, Notice, PageHeader, StatusBadge } from '../../components/ui';
import { useListState } from '../../hooks/useListState';
import { formatMoment, fullName, gradeText, listName, rosterByName } from '../../utils';
import { TermSelect } from '../terms/TermSelect';
import { useCurrentTerm } from '../terms/useTerms';
import { useOffering } from '../offerings/useOfferings';
import { SectionSelect } from '../offerings/SectionSelect';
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
  const currentTerm = useCurrentTerm();
  const { data: section, isLoading, error, refetch } = useOffering(sectionId);
  const [chosenTerm, setChosenTerm] = useState<string | null>(null);
  const termId = chosenTerm ?? section?.termId ?? currentTerm.data?.id ?? '';
  const [target, setTarget] = useState<GradeTarget | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const roster = rosterByName(section).filter((e) => e.status !== 'DROPPED');
  const graded = roster.filter((e) => e.grade).length;
  const className = section ? `${section.course.code} ${section.section}` : '';

  const columns: ColumnDef<OfferingRosterItem>[] = [
    {
      id: 'student',
      header: 'Student',
      cell: (e) => (
        <>
          <span className="font-medium">{listName(e.student)}</span>
          <span className="block text-muted">{e.student.email}</span>
        </>
      ),
    },
    {
      id: 'number',
      header: 'Number',
      className: 'whitespace-nowrap tabular-nums',
      cell: (e) => e.student.studentNumber,
    },
    {
      id: 'year',
      header: 'Year',
      align: 'right',
      className: 'max-sm:hidden!',
      cell: (e) => e.student.yearLevel,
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
      className: 'max-sm:hidden!',
      cell: (e) => e.grade?.letterGrade || <span className="text-muted">None</span>,
    },
    {
      id: 'result',
      header: 'Result',
      cell: (e) => (
        <StatusBadge
          status={e.grade ? resolveGradeStatus(e.grade.remarks, e.grade.numericGrade) : 'PENDING'}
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
        error={sectionId ? error : null}
        onRetry={refetch}
        emptyMessage={
          sectionId
            ? 'Nobody is enrolled in this section'
            : 'Choose a section to see its class list'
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
              <SectionSelect
                termId={termId}
                value={sectionId}
                emptyLabel="Choose a section"
                onChange={(id) => {
                  setSaved(null);
                  onSelect(id);
                }}
              />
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
  const [sectionId, setSectionId] = useState('');
  const [target, setTarget] = useState<GradeTarget | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const { search: _, ...query } = list.query;
  const { data, isLoading, error, refetch } = useGrades({
    ...query,
    termId: termId || undefined,
    studentId: studentId || undefined,
    courseOfferingId: sectionId || undefined,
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
      id: 'letter',
      header: 'Letter',
      className: 'max-sm:hidden!',
      cell: (g) => g.letterGrade,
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
      cell: (g) => formatMoment(g.submittedAt),
    },
  ];
  if (!isStudent) {
    columns.push({
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (g) =>
        g.enrollment && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Change grade for ${fullName(g.enrollment.student)}`}
            onClick={() =>
              setTarget({
                enrollmentId: g.enrollmentId,
                student: g.enrollment!.student,
                className: `${g.enrollment!.courseOffering.course.code} ${g.enrollment!.courseOffering.section}`,
                grade: g,
              })
            }
          >
            Change
          </Button>
        ),
    });
  }

  return (
    <>
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}
      <DataTable
        caption="Recorded grades"
        data={data?.data ?? []}
        columns={columns}
        {...list.sorting}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage={
          termId || studentId || sectionId ? 'No grades match these filters' : 'No grades yet'
        }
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
            <div className={isStudent ? 'col-span-2 lg:max-w-80!' : ''}>
              <TermSelect
                value={termId}
                onChange={(id) => {
                  setTermId(id);
                  setSectionId('');
                  list.resetPage();
                }}
              />
            </div>
            {!isStudent && (
              <SectionSelect
                termId={termId}
                value={sectionId}
                onChange={(id) => {
                  setSectionId(id);
                  list.resetPage();
                }}
              />
            )}
          </Filters>
        }
      />
      {target && (
        <GradeEntryModal target={target} onClose={() => setTarget(null)} onSaved={setSaved} />
      )}
    </>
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
