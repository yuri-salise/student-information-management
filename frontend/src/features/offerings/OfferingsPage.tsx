import { useState, type FC } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, Meter, type ColumnDef } from '../../components/data';
import { Button, ConfirmDialog, Notice, PageHeader } from '../../components/ui';
import { useListState } from '../../hooks/useListState';
import { fullName } from '../../utils';
import { TermSelect } from '../terms/TermSelect';
import { useCurrentTerm } from '../terms/useTerms';
import { useDeleteOffering, useOfferings } from './useOfferings';
import { OfferingFormModal } from './OfferingFormModal';
import { OfferingRosterModal } from './OfferingRosterModal';
import { EnrollModal } from '../enrollments/EnrollModal';
import { MANAGER_ROLES, type CourseOffering } from '../../types';

type OpenDialog =
  { kind: 'add' } | { kind: 'edit' | 'delete' | 'roster' | 'enroll'; offering: CourseOffering };

const termColumn: ColumnDef<CourseOffering> = {
  id: 'term',
  header: 'Term',
  cell: (o) => o.term?.name,
};

export const OfferingsPage: FC = () => {
  const { user } = useAuth();
  const canManage = !!user && MANAGER_ROLES.includes(user.role);
  const [params] = useSearchParams();

  const list = useListState({ sortBy: 'course', search: params.get('search') ?? '' });
  const currentTerm = useCurrentTerm();
  // null until someone chooses, so the page opens on the current term
  const [chosenTerm, setChosenTerm] = useState<string | null>(null);
  const termId = chosenTerm ?? currentTerm.data?.id ?? '';
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const deleteOffering = useDeleteOffering();
  const { data, isLoading, error, refetch } = useOfferings(
    { ...list.query, termId: termId || undefined },
    !currentTerm.isLoading,
  );
  const close = () => setDialog(null);
  const canSeeRoster = (o: CourseOffering) => canManage || o.instructorId === user?.id;

  const columns: ColumnDef<CourseOffering>[] = [
    {
      id: 'course',
      header: 'Section',
      sortKey: 'course',
      cell: (o) => (
        <>
          {canSeeRoster(o) ? (
            <button
              type="button"
              className="record-link"
              onClick={() => setDialog({ kind: 'roster', offering: o })}
            >
              {o.course.code} {o.section}
            </button>
          ) : (
            <span className="font-medium">
              {o.course.code} {o.section}
            </span>
          )}
          <span className="block text-muted">{o.course.title}</span>
        </>
      ),
    },
    ...(termId ? [] : [termColumn]),
    {
      id: 'instructor',
      header: 'Instructor',
      cell: (o) => fullName(o.instructor) || <span className="text-warn">Not assigned</span>,
    },
    {
      id: 'schedule',
      header: 'Schedule',
      className: 'whitespace-nowrap',
      cell: (o) => o.schedule || <span className="text-muted">Not set</span>,
    },
    {
      id: 'room',
      header: 'Room',
      cell: (o) => o.room || <span className="text-muted">Not set</span>,
    },
    {
      id: 'seats',
      header: 'Seats taken',
      sortKey: 'capacity',
      cell: (o) => (
        <Meter
          value={o.enrolledCount}
          max={o.capacity}
          label={`Seats taken in ${o.course.code} ${o.section}`}
          note={o.isFull ? 'Full' : undefined}
        />
      ),
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (o) => {
        const name = `${o.course.code} ${o.section}`;
        return (
          <>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Edit ${name}`}
              onClick={() => setDialog({ kind: 'edit', offering: o })}
            >
              Edit
            </Button>
            {user.role === 'ADMIN' && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${name}`}
                onClick={() => setDialog({ kind: 'delete', offering: o })}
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
        title="Course offerings"
        actions={
          canManage && <Button onClick={() => setDialog({ kind: 'add' })}>Add section</Button>
        }
      />
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}
      <DataTable
        caption="Sections"
        data={data?.data ?? []}
        columns={columns}
        {...list.sorting}
        isLoading={isLoading || currentTerm.isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage={
          list.search ? 'No section matches this search' : 'No sections in this term yet'
        }
        pagination={data && { meta: data.meta, ...list.paging }}
        toolbar={
          <Filters
            search={{
              value: list.search,
              onChange: list.setSearch,
              label: 'Search course or section',
            }}
          >
            <div className="col-span-2 lg:max-w-80!">
              <TermSelect
                value={termId}
                onChange={(id) => {
                  setChosenTerm(id);
                  list.resetPage();
                }}
              />
            </div>
          </Filters>
        }
      />

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <OfferingFormModal
          offering={dialog.kind === 'edit' ? dialog.offering : null}
          defaultTermId={termId}
          onClose={close}
          onSaved={(o) => setSaved(`Saved ${o.course.code} ${o.section}.`)}
        />
      )}
      {dialog?.kind === 'roster' && (
        <OfferingRosterModal
          offeringId={dialog.offering.id}
          onClose={close}
          onEnroll={
            canManage && !dialog.offering.isFull
              ? () => setDialog({ kind: 'enroll', offering: dialog.offering })
              : undefined
          }
        />
      )}
      {dialog?.kind === 'enroll' && (
        <EnrollModal section={dialog.offering} onClose={close} onSaved={setSaved} />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.offering.course.code} ${dialog.offering.section}?`}
          confirmText="Delete section"
          onClose={close}
          onConfirm={async () => {
            await deleteOffering.mutateAsync(dialog.offering.id);
            setSaved(`Deleted ${dialog.offering.course.code} ${dialog.offering.section}.`);
          }}
        >
          <p>This cannot be undone. A section with enrolled students cannot be deleted.</p>
        </ConfirmDialog>
      )}
    </div>
  );
};
