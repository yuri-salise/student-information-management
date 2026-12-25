import { useState, type FC } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, type ColumnDef } from '../../components/data';
import { Button, ConfirmDialog, Notice, PageHeader, Select } from '../../components/ui';
import { useListState } from '../../hooks/useListState';
import { ROLE_LABELS, fullName, listName } from '../../utils';
import { useToggleUserStatus, useUsers } from './useUsers';
import { UserFormModal } from './UserFormModal';
import type { UserDetails, UserRole } from '../../types';

type OpenDialog = { kind: 'add' } | { kind: 'edit' | 'toggle'; user: UserDetails };

const studentColumn: ColumnDef<UserDetails> = {
  id: 'student',
  header: 'Student record',
  className: 'whitespace-nowrap',
  cell: (u) =>
    u.role !== 'STUDENT' ? (
      <span className="text-muted">Not a student</span>
    ) : u.student ? (
      <span className="tabular-nums">{u.student.studentNumber}</span>
    ) : (
      <span className="text-warn">Not linked</span>
    ),
};

export const UsersPage: FC = () => {
  const { user: currentUser } = useAuth();
  const list = useListState({ sortBy: 'lastName' });
  const [role, setRole] = useState('INSTRUCTOR');
  const [active, setActive] = useState('');
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const toggleStatus = useToggleUserStatus();
  const { data, isLoading, error, refetch } = useUsers({
    ...list.query,
    role: role || undefined,
    isActive: active ? active === 'yes' : undefined,
  });

  const close = () => setDialog(null);
  // The API refuses these too: registrars do not manage administrators or other registrars
  const canManage = (u: UserDetails) =>
    u.id !== currentUser?.id &&
    (currentUser?.role === 'ADMIN' || u.role === 'INSTRUCTOR' || u.role === 'STUDENT');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users and faculty"
        description="Everyone who can sign in."
        actions={<Button onClick={() => setDialog({ kind: 'add' })}>Add user</Button>}
      />
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}

      <DataTable
        caption="Users"
        data={data?.data ?? []}
        {...list.sorting}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No user matches these filters"
        pagination={data && { meta: data.meta, ...list.paging }}
        toolbar={
          <Filters
            search={{
              value: list.search,
              onChange: list.setSearch,
              label: 'Search name or email',
            }}
          >
            <Select
              aria-label="Role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                list.resetPage();
              }}
            >
              <option value="">All roles</option>
              <option value="ADMIN,REGISTRAR">All office staff</option>
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Sign-in"
              value={active}
              onChange={(e) => {
                setActive(e.target.value);
                list.resetPage();
              }}
            >
              <option value="">Any sign-in state</option>
              <option value="yes">Can sign in</option>
              <option value="no">Switched off</option>
            </Select>
          </Filters>
        }
        columns={[
          {
            id: 'name',
            header: 'Name',
            sortKey: 'lastName',
            cell: (u) => <span className="font-medium">{listName(u)}</span>,
          },
          { id: 'email', header: 'Email', sortKey: 'email', cell: (u) => u.email },
          { id: 'role', header: 'Role', sortKey: 'role', cell: (u) => ROLE_LABELS[u.role] },
          ...(role === '' || role === 'STUDENT' ? [studentColumn] : []),
          {
            id: 'active',
            header: 'Sign-in',
            cell: (u) => (u.isActive ? 'Allowed' : <span className="text-warn">Switched off</span>),
          },
          {
            id: 'actions',
            header: 'Actions',
            align: 'right',
            className: 'whitespace-nowrap',
            cell: (u) =>
              canManage(u) && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${fullName(u)}`}
                    onClick={() => setDialog({ kind: 'edit', user: u })}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`${u.isActive ? 'Switch off' : 'Switch on'} sign-in for ${fullName(u)}`}
                    onClick={() => setDialog({ kind: 'toggle', user: u })}
                  >
                    {u.isActive ? 'Switch off' : 'Switch on'}
                  </Button>
                </>
              ),
          },
        ]}
      />

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <UserFormModal
          user={dialog.kind === 'edit' ? dialog.user : null}
          onClose={close}
          onSaved={(u) => setSaved(`Saved ${fullName(u)}.`)}
        />
      )}
      {dialog?.kind === 'toggle' && (
        <ConfirmDialog
          title={`Switch ${dialog.user.isActive ? 'off' : 'on'} sign-in for ${fullName(dialog.user)}?`}
          confirmText={dialog.user.isActive ? 'Switch off' : 'Switch on'}
          destructive={dialog.user.isActive}
          onClose={close}
          onConfirm={async () => {
            await toggleStatus.mutateAsync(dialog.user.id);
            setSaved(
              `${fullName(dialog.user)} ${dialog.user.isActive ? 'can no longer' : 'can now'} sign in.`,
            );
          }}
        >
          <p>
            {dialog.user.isActive
              ? 'Their records stay as they are. You can switch sign-in back on at any time.'
              : 'They can sign in again with their present password.'}
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
};
