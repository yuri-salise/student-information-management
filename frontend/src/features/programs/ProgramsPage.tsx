import { useState, type FC } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, type ColumnDef } from '../../components/data';
import { Button, ConfirmDialog, Notice, PageHeader } from '../../components/ui';
import { useDebounced } from '../../hooks/useListState';
import { useDeleteProgram, usePrograms } from './usePrograms';
import { ProgramFormModal } from './ProgramFormModal';
import { MANAGER_ROLES, type Program } from '../../types';

type OpenDialog = { kind: 'add' } | { kind: 'edit' | 'delete'; program: Program };

export const ProgramsPage: FC = () => {
  const { user } = useAuth();
  const canManage = !!user && MANAGER_ROLES.includes(user.role);

  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const deleteProgram = useDeleteProgram();
  const { data, isLoading, error, refetch } = usePrograms({
    search: useDebounced(search.trim()) || undefined,
  });
  const close = () => setDialog(null);

  const columns: ColumnDef<Program>[] = [
    {
      id: 'name',
      header: 'Program',
      cell: (p) => (
        <>
          <span className="font-medium">{p.name}</span>
          {p.description && <span className="block text-muted">{p.description}</span>}
        </>
      ),
    },
    { id: 'code', header: 'Code', cell: (p) => p.code },
    { id: 'department', header: 'Department', cell: (p) => p.department || 'Not set' },
    {
      id: 'students',
      header: 'Students',
      align: 'right',
      cell: (p) => p._count?.students ?? 0,
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (p) => (
        <>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Edit ${p.code}`}
            onClick={() => setDialog({ kind: 'edit', program: p })}
          >
            Edit
          </Button>
          {user.role === 'ADMIN' && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Delete ${p.code}`}
              onClick={() => setDialog({ kind: 'delete', program: p })}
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
        title="Programs"
        actions={
          canManage && <Button onClick={() => setDialog({ kind: 'add' })}>Add program</Button>
        }
      />
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}
      <DataTable
        caption="Programs"
        data={data ?? []}
        columns={columns}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage={search ? 'No program matches this search' : 'No programs yet'}
        toolbar={
          <Filters
            search={{
              value: search,
              onChange: setSearch,
              label: 'Search code, name or department',
            }}
          />
        }
      />

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <ProgramFormModal
          program={dialog.kind === 'edit' ? dialog.program : null}
          onClose={close}
          onSaved={(p) => setSaved(`Saved ${p.code}, ${p.name}.`)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.program.name}?`}
          confirmText="Delete program"
          onClose={close}
          onConfirm={async () => {
            await deleteProgram.mutateAsync(dialog.program.id);
            setSaved(`Deleted ${dialog.program.code}.`);
          }}
        >
          <p>This cannot be undone. A program that has students cannot be deleted.</p>
        </ConfirmDialog>
      )}
    </div>
  );
};
