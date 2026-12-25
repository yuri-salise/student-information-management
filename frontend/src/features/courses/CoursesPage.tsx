import { useState, type FC } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Filters, type ColumnDef } from '../../components/data';
import { Button, ConfirmDialog, Notice, PageHeader, Select } from '../../components/ui';
import { useListState } from '../../hooks/useListState';
import { useDepartments } from '../programs/usePrograms';
import { useCourses, useDeleteCourse } from './useCourses';
import { CourseFormModal } from './CourseFormModal';
import { MANAGER_ROLES, type Course } from '../../types';

type OpenDialog = { kind: 'add' } | { kind: 'edit' | 'delete'; course: Course };

export const CoursesPage: FC = () => {
  const { user } = useAuth();
  const canManage = !!user && MANAGER_ROLES.includes(user.role);

  const list = useListState({ sortBy: 'code' });
  const [department, setDepartment] = useState('');
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const departments = useDepartments(department);
  const deleteCourse = useDeleteCourse();
  const { data, isLoading, error, refetch } = useCourses({
    ...list.query,
    department: department || undefined,
  });
  const close = () => setDialog(null);

  const columns: ColumnDef<Course>[] = [
    {
      id: 'title',
      header: 'Course',
      sortKey: 'title',
      cell: (c) => (
        <>
          <span className="font-medium">{c.title}</span>
          {c.description && <span className="block text-muted">{c.description}</span>}
        </>
      ),
    },
    { id: 'code', header: 'Code', sortKey: 'code', cell: (c) => c.code },
    {
      id: 'department',
      header: 'Department',
      sortKey: 'department',
      cell: (c) => c.department || 'Not set',
    },
    {
      id: 'credits',
      header: 'Units',
      sortKey: 'credits',
      align: 'right',
      cell: (c) => c.credits,
    },
    {
      id: 'offerings',
      header: 'Sections',
      align: 'right',
      cell: (c) => c._count?.offerings ?? 0,
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (c) => (
        <>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Edit ${c.code}`}
            onClick={() => setDialog({ kind: 'edit', course: c })}
          >
            Edit
          </Button>
          {user.role === 'ADMIN' && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Delete ${c.code}`}
              onClick={() => setDialog({ kind: 'delete', course: c })}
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
        title="Courses"
        actions={
          canManage && <Button onClick={() => setDialog({ kind: 'add' })}>Add course</Button>
        }
      />
      {saved && (
        <Notice tone="ok" onDismiss={() => setSaved(null)}>
          {saved}
        </Notice>
      )}
      <DataTable
        caption="Courses"
        data={data?.data ?? []}
        columns={columns}
        {...list.sorting}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage={
          list.search || department ? 'No course matches these filters' : 'No courses yet'
        }
        pagination={data && { meta: data.meta, ...list.paging }}
        toolbar={
          <Filters
            search={{
              value: list.search,
              onChange: list.setSearch,
              label: 'Search code or title',
            }}
          >
            <div className="col-span-2 lg:max-w-72!">
              <Select
                aria-label="Department"
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  list.resetPage();
                }}
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </Select>
            </div>
          </Filters>
        }
      />

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && (
        <CourseFormModal
          course={dialog.kind === 'edit' ? dialog.course : null}
          onClose={close}
          onSaved={(c) => setSaved(`Saved ${c.code} ${c.title}.`)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.course.code} ${dialog.course.title}?`}
          confirmText="Delete course"
          onClose={close}
          onConfirm={async () => {
            await deleteCourse.mutateAsync(dialog.course.id);
            setSaved(`Deleted ${dialog.course.code}.`);
          }}
        >
          <p>This cannot be undone. A course that has sections cannot be deleted.</p>
        </ConfirmDialog>
      )}
    </div>
  );
};
