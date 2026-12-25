import { useState, type FC } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, type ColumnDef } from '../../components/data';
import { Button, ConfirmDialog, Notice, PageHeader } from '../../components/ui';
import { formatDay, termTiming } from '../../utils';
import { useDeleteTerm, useTerms } from './useTerms';
import { TermFormModal } from './TermFormModal';
import { MANAGER_ROLES, type AcademicTerm } from '../../types';

type OpenDialog = { kind: 'add' } | { kind: 'edit' | 'delete'; term: AcademicTerm };

export const TermsPage: FC = () => {
  const { user } = useAuth();
  const canManage = !!user && MANAGER_ROLES.includes(user.role);

  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const deleteTerm = useDeleteTerm();
  const { data, isLoading, error, refetch } = useTerms();
  const close = () => setDialog(null);

  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();
  const terms = (data ?? []).filter((t) =>
    `${t.code} ${t.name} ${t.academicYear} ${t.semester}`.toLowerCase().includes(needle),
  );

  const columns: ColumnDef<AcademicTerm>[] = [
    {
      id: 'name',
      header: 'Term',
      cell: (t) => (
        <>
          <span className="font-medium">{t.name}</span>
          <span className="block text-muted">{t.code}</span>
        </>
      ),
    },
    {
      id: 'dates',
      header: 'Dates',
      cell: (t) => `${formatDay(t.startDate)} to ${formatDay(t.endDate)}`,
    },
    {
      id: 'state',
      header: 'State',
      cell: (t) =>
        t.isCurrent ? (
          <span className="font-medium">Current, {termTiming(t)}</span>
        ) : (
          <span className="inline-block text-muted first-letter:uppercase">{termTiming(t)}</span>
        ),
    },
    {
      id: 'sections',
      header: 'Sections',
      align: 'right',
      cell: (t) => t._count?.offerings ?? 0,
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (t) => (
        <>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Edit ${t.name}`}
            onClick={() => setDialog({ kind: 'edit', term: t })}
          >
            Edit
          </Button>
          {user.role === 'ADMIN' && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Delete ${t.name}`}
              onClick={() => setDialog({ kind: 'delete', term: t })}
            >
              Delete
            </Button>
          )}
        </>
      ),
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Academic terms"
        description="Students can enroll only in the current term."
        actions={canManage && <Button onClick={() => setDialog({ kind: 'add' })}>Add term</Button>}
      />
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}
      <DataTable
        caption="Academic terms"
        data={terms}
        columns={columns}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage={needle ? 'No term matches this search' : 'No terms yet'}
        emptyDescription={needle ? undefined : 'Add the first term before you open sections.'}
        toolbar={
          <Filters
            search={{ value: search, onChange: setSearch, label: 'Search name, code or year' }}
          />
        }
      />

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <TermFormModal
          term={dialog.kind === 'edit' ? dialog.term : null}
          onClose={close}
          onSaved={(t) => setSaved(`Saved ${t.name}.`)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.term.name}?`}
          confirmText="Delete term"
          onClose={close}
          onConfirm={async () => {
            await deleteTerm.mutateAsync(dialog.term.id);
            setSaved(`Deleted ${dialog.term.name}.`);
          }}
        >
          <p>This cannot be undone. A term that has sections cannot be deleted.</p>
        </ConfirmDialog>
      )}
    </div>
  );
};
