import type { FC } from 'react';
import { FieldRow, FormDialog, Input, Select } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { useDepartments } from '../programs/usePrograms';
import { useCreateCourse, useUpdateCourse } from './useCourses';
import type { Course } from '../../types';

export interface CourseFormModalProps {
  course: Course | null;
  onClose: () => void;
  onSaved: (course: Course) => void;
}

export const CourseFormModal: FC<CourseFormModalProps> = ({ course, onClose, onSaved }) => {
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const departments = useDepartments(course?.department);
  const form = useForm({
    code: course?.code ?? '',
    title: course?.title ?? '',
    credits: String(course?.credits ?? 3),
    department: course?.department ?? '',
    description: course?.description ?? '',
  });

  return (
    <FormDialog
      title={course ? 'Edit course' : 'Add a course'}
      submitText={course ? 'Save changes' : 'Add course'}
      isSaving={form.isSaving}
      error={form.formError}
      onClose={onClose}
      onSubmit={form.onSubmit(
        (v) => ({
          ...(!v.code.trim() && { code: 'Enter the course code' }),
          ...(!v.title.trim() && { title: 'Enter the course title' }),
          ...(!/^([1-9]|10)$/.test(v.credits.trim()) && {
            credits: 'Enter a whole number from 1 to 10',
          }),
          ...(!v.department && { department: 'Choose a department' }),
        }),
        async (v) => {
          const data = {
            code: v.code.trim().toUpperCase(),
            title: v.title.trim(),
            credits: Number(v.credits),
            department: v.department,
            description: v.description.trim(),
          };
          onSaved(
            course
              ? await updateCourse.mutateAsync({ id: course.id, data })
              : await createCourse.mutateAsync(data),
          );
          onClose();
        },
      )}
    >
      <FieldRow>
        <Input label="Code" required helperText="For example CS101" {...form.field('code')} />
        <Input
          label="Units"
          type="number"
          min={1}
          max={10}
          required
          {...form.field('credits')}
        />
      </FieldRow>
      <Input label="Title" required {...form.field('title')} />
      <Select
        label="Department"
        required
        placeholder="Choose a department"
        options={departments.map((d) => ({ value: d, label: d }))}
        {...form.field('department')}
      />
      <Input label="Description" {...form.field('description')} />
    </FormDialog>
  );
};
