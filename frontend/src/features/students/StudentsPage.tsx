import { useState, type FC } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import { fullName, listName } from '../../utils';
import { usePrograms } from '../programs/usePrograms';
import { useDeleteStudent, useStudents } from './useStudents';
import { StudentFormModal } from './StudentFormModal';
import { StudentDetailModal } from './StudentDetailModal';
import { ProvisionAccountModal } from './ProvisionAccountModal';
import { MANAGER_ROLES, type Student, type StudentStatus } from '../../types';

type OpenDialog =
  | { kind: 'add' }
  | { kind: 'edit' | 'login' | 'deactivate'; student: Student }
  | { kind: 'view'; id: string };

export const StudentsPage: FC = () => {
  const { user } = useAuth();
  const canManage = !!user && MANAGER_ROLES.includes(user.role);
  const [params] = useSearchParams();

  const list = useListState({ sortBy: 'lastName' });
  const [programId, setProgramId] = useState('');
  const [yearLevel, setYearLevel] = useState('');
  const [status, setStatus] = useState('');
  const [login, setLogin] = useState(params.get('login') === 'no' ? 'no' : '');
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const { data: programs = [] } = usePrograms();
  const deactivate = useDeleteStudent();
  const { data, isLoading, error, refetch } = useStudents({
    ...list.query,
    programId: programId || undefined,
    yearLevel: yearLevel ? Number(yearLevel) : undefined,
    status: (status as StudentStatus) || undefined,
    portalLogin: (login as 'yes' | 'no') || undefined,
  });

  const filter = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    list.resetPage();
  };
  const hasFilters = !!(list.search || programId || yearLevel || status || login);
  const clearFilters = () => {
    list.setSearch('');
    [setProgramId, setYearLevel, setStatus, setLogin].forEach((set) => set(''));
  };
  const close = () => setDialog(null);

  const columns: ColumnDef<Student>[] = [
    {
      id: 'name',
      header: 'Student',
      sortKey: 'lastName',
      cell: (s) => (
        <>
          <button
            type="button"
            className="record-link"
            onClick={() => setDialog({ kind: 'view', id: s.id })}
          >
            {listName(s)}
          </button>
          <span className="block text-muted">{s.email}</span>
        </>
      ),
    },
    {
      id: 'number',
      header: 'Number',
      sortKey: 'studentNumber',
      className: 'whitespace-nowrap tabular-nums',
      cell: (s) => s.studentNumber,
    },
    {
      id: 'program',
      header: 'Program',
      cell: (s) => <span title={s.program?.name}>{s.program?.code ?? 'None'}</span>,
    },
    {
      id: 'year',
      header: 'Year',
      sortKey: 'yearLevel',
      align: 'right',
      cell: (s) => s.yearLevel,
    },
    {
      id: 'status',
      header: 'Status',
      sortKey: 'status',
      cell: (s) => <StatusBadge status={s.status} />,
    },
    {
      id: 'login',
      header: 'Login',
      className: 'whitespace-nowrap',
      cell: (s) =>
        s.user ? (
          <span className="text-muted">{s.user.isActive ? 'Yes' : 'Switched off'}</span>
        ) : canManage ? (
          <button
            type="button"
            className="font-medium text-accent-text hover:underline"
            aria-label={`Create a login for ${fullName(s)}`}
            onClick={() => setDialog({ kind: 'login', student: s })}
          >
            Create login
          </button>
        ) : (
          <span className="text-muted">No</span>
        ),
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (s) => (
        <>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Edit ${fullName(s)}`}
            onClick={() => setDialog({ kind: 'edit', student: s })}
          >
            Edit
          </Button>
          {s.status === 'ACTIVE' && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Deactivate ${fullName(s)}`}
              onClick={() => setDialog({ kind: 'deactivate', student: s })}
            >
              Deactivate
            </Button>
          )}
        </>
      ),
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Students"
        actions={
          canManage && <Button onClick={() => setDialog({ kind: 'add' })}>Add student</Button>
        }
      />
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}

      <DataTable
        caption="Students"
        data={data?.data ?? []}
        columns={columns}
        {...list.sorting}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage={hasFilters ? 'No student matches these filters' : 'No students yet'}
        emptyAction={
          hasFilters ? (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : undefined
        }
        pagination={data && { meta: data.meta, ...list.paging }}
        toolbar={
          <Filters
            search={{
              value: list.search,
              onChange: list.setSearch,
              label: 'Search name, number or email',
            }}
            onClear={hasFilters ? clearFilters : undefined}
          >
            <Select aria-label="Program" value={programId} onChange={filter(setProgramId)}>
              <option value="">All programs</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                </option>
              ))}
            </Select>
            <Select aria-label="Year level" value={yearLevel} onChange={filter(setYearLevel)}>
              <option value="">All years</option>
              {[1, 2, 3, 4, 5].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </Select>
            <Select aria-label="Status" value={status} onChange={filter(setStatus)}>
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="GRADUATED">Graduated</option>
              <option value="SUSPENDED">Suspended</option>
            </Select>
            <Select aria-label="Login" value={login} onChange={filter(setLogin)}>
              <option value="">Any login</option>
              <option value="yes">Has a login</option>
              <option value="no">No login</option>
            </Select>
          </Filters>
        }
      />

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <StudentFormModal
          student={dialog.kind === 'edit' ? dialog.student : null}
          onClose={close}
          onSaved={(s) => setSaved(`Saved ${fullName(s)}, ${s.studentNumber}.`)}
        />
      )}
      {dialog?.kind === 'view' && (
        <StudentDetailModal
          studentId={dialog.id}
          onClose={close}
          onEdit={canManage ? (student) => setDialog({ kind: 'edit', student }) : undefined}
        />
      )}
      {dialog?.kind === 'login' && (
        <ProvisionAccountModal
          student={dialog.student}
          onClose={close}
          onSaved={() => setSaved(`${fullName(dialog.student)} can now sign in.`)}
        />
      )}
      {dialog?.kind === 'deactivate' && (
        <ConfirmDialog
          title={`Deactivate ${fullName(dialog.student)}?`}
          confirmText="Deactivate"
          onClose={close}
          onConfirm={async () => {
            const res = await deactivate.mutateAsync(dialog.student.id);
            setSaved(res.message);
          }}
        >
          <p>Enrollments and grades are kept, and the student is marked inactive.</p>
          <p className="text-muted">
            A student who has never enrolled has no history to keep, so that record is deleted.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
};
