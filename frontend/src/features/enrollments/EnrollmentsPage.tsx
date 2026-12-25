import { useState, type FC } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, type ColumnDef } from '../../components/data';
import {
  Button,
  ConfirmDialog,
  Notice,
  PageHeader,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useListState } from '../../hooks/useListState';
import { count, formatMoment, fullName, gradeText, listName } from '../../utils';
import { TermSelect } from '../terms/TermSelect';
import { useCurrentTerm } from '../terms/useTerms';
import { SectionSelect } from '../offerings/SectionSelect';
import { StudentSearchSelect } from '../students/StudentSearchSelect';
import { useDeleteEnrollment, useEnrollments, useUpdateEnrollment } from './useEnrollments';
import { EnrollModal } from './EnrollModal';
import { MANAGER_ROLES, type Enrollment, type EnrollmentStatus } from '../../types';

type OpenDialog = { kind: 'enroll' } | { kind: 'drop' | 'delete'; enrollment: Enrollment };

const className = (e: Enrollment) => `${e.courseOffering.course.code} ${e.courseOffering.section}`;

const termColumn: ColumnDef<Enrollment> = {
  id: 'term',
  header: 'Term',
  cell: (e) => e.courseOffering.term?.name,
};

export const EnrollmentsPage: FC = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const canManage = !!user && MANAGER_ROLES.includes(user.role);

  const list = useListState({ sortBy: 'enrolledAt', sortOrder: 'desc' });
  const currentTerm = useCurrentTerm();
  const [chosenTerm, setChosenTerm] = useState<string | null>(null);
  const termId = chosenTerm ?? currentTerm.data?.id ?? '';
  const [status, setStatus] = useState('');
  const [studentId, setStudentId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const updateEnrollment = useUpdateEnrollment();
  const deleteEnrollment = useDeleteEnrollment();
  const { search: _, ...query } = list.query;
  const { data, isLoading, error, refetch } = useEnrollments(
    {
      ...query,
      termId: termId || undefined,
      status: (status as EnrollmentStatus) || undefined,
      studentId: studentId || undefined,
      courseOfferingId: sectionId || undefined,
    },
    !currentTerm.isLoading,
  );
  const close = () => setDialog(null);

  const course: ColumnDef<Enrollment> = {
    id: 'course',
    header: 'Class',
    cell: ({ courseOffering: o }) => (
      <>
        <span className={isStudent ? 'font-medium' : ''}>{o.course.title}</span>
        <span className="block text-muted">
          {o.course.code} {o.section}, {count(o.course.credits, 'unit')}
        </span>
      </>
    ),
  };
  const columns: ColumnDef<Enrollment>[] = [
    ...(isStudent
      ? [course]
      : [
          {
            id: 'student',
            header: 'Student',
            cell: (e: Enrollment) => (
              <>
                <span className="font-medium">{listName(e.student)}</span>
                <span className="block text-muted tabular-nums">{e.student.studentNumber}</span>
              </>
            ),
          },
          course,
        ]),
    ...(termId ? [] : [termColumn]),
    {
      id: 'instructor',
      header: 'Instructor',
      cell: ({ courseOffering: o }) =>
        fullName(o.instructor) || <span className="text-muted">Not assigned</span>,
    },
    {
      id: 'schedule',
      header: 'Schedule',
      className: 'whitespace-nowrap',
      cell: ({ courseOffering: o }) => (
        <>
          {o.schedule || <span className="text-muted">Not set</span>}
          {o.room && <span className="block text-muted">{o.room}</span>}
        </>
      ),
    },
    {
      id: 'enrolledAt',
      header: 'Enrolled',
      sortKey: 'enrolledAt',
      className: 'whitespace-nowrap max-sm:hidden!',
      cell: (e) => formatMoment(e.enrolledAt),
    },
    {
      id: 'status',
      header: 'Status',
      sortKey: 'status',
      cell: (e) => <StatusBadge status={e.status} />,
    },
    {
      id: 'grade',
      header: 'Grade',
      align: 'right',
      cell: (e) => gradeText(e.grade) ?? <span className="text-muted">Not yet</span>,
    },
  ];
  if (canManage || isStudent) {
    columns.push({
      id: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (e) => {
        const target = isStudent ? className(e) : `${fullName(e.student)} from ${className(e)}`;
        return (
          <>
            {e.status === 'ENROLLED' && !e.grade && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Drop ${target}`}
                onClick={() => setDialog({ kind: 'drop', enrollment: e })}
              >
                Drop
              </Button>
            )}
            {canManage && !e.grade && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${target}`}
                onClick={() => setDialog({ kind: 'delete', enrollment: e })}
              >
                Delete
              </Button>
            )}
          </>
        );
      },
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={isStudent ? 'Your classes' : 'Enrollments'}
        actions={
          (canManage || isStudent) && (
            <Button onClick={() => setDialog({ kind: 'enroll' })}>
              {isStudent ? 'Enroll in classes' : 'Enroll a student'}
            </Button>
          )
        }
      />
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}
      <DataTable
        caption="Enrollments"
        data={data?.data ?? []}
        columns={columns}
        {...list.sorting}
        isLoading={isLoading || currentTerm.isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No enrollments match these filters"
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
            <TermSelect
              value={termId}
              onChange={(id) => {
                setChosenTerm(id);
                setSectionId('');
                list.resetPage();
              }}
            />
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
            <Select
              aria-label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                list.resetPage();
              }}
            >
              <option value="">Any status</option>
              <option value="ENROLLED">Enrolled</option>
              <option value="COMPLETED">Completed</option>
              <option value="DROPPED">Dropped</option>
            </Select>
          </Filters>
        }
      />

      {dialog?.kind === 'enroll' && <EnrollModal onClose={close} onSaved={setSaved} />}
      {dialog?.kind === 'drop' && (
        <ConfirmDialog
          title={`Drop ${className(dialog.enrollment)}?`}
          confirmText="Drop class"
          onClose={close}
          onConfirm={async () => {
            await updateEnrollment.mutateAsync({
              id: dialog.enrollment.id,
              data: { status: 'DROPPED' },
            });
            setSaved(`Dropped ${className(dialog.enrollment)}.`);
          }}
        >
          <p>
            {isStudent ? 'You lose' : `${fullName(dialog.enrollment.student)} loses`} the seat, and
            someone else may take it. The record shows the class as dropped.
          </p>
        </ConfirmDialog>
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete this enrollment?"
          confirmText="Delete enrollment"
          onClose={close}
          onConfirm={async () => {
            await deleteEnrollment.mutateAsync(dialog.enrollment.id);
            setSaved(
              `Deleted ${fullName(dialog.enrollment.student)}'s enrollment in ${className(dialog.enrollment)}.`,
            );
          }}
        >
          <p>
            {fullName(dialog.enrollment.student)}, {className(dialog.enrollment)}. Use this only for
            an enrollment made by mistake. It cannot be undone, and no trace stays on the record.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
};
