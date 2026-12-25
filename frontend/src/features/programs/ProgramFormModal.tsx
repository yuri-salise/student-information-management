import type { FC } from 'react';
import { FormDialog, Input, Textarea } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { useCreateProgram, useUpdateProgram } from './usePrograms';
import type { Program } from '../../types';

export interface ProgramFormModalProps {
  program: Program | null;
  onClose: () => void;
  onSaved: (program: Program) => void;
}

export const ProgramFormModal: FC<ProgramFormModalProps> = ({ program, onClose, onSaved }) => {
  const createProgram = useCreateProgram();
  const updateProgram = useUpdateProgram();
  const form = useForm({
    code: program?.code ?? '',
    name: program?.name ?? '',
    department: program?.department ?? '',
    description: program?.description ?? '',
  });

  return (
    <FormDialog
      title={program ? 'Edit program' : 'Add a program'}
      submitText={program ? 'Save changes' : 'Add program'}
      isSaving={form.isSaving}
      error={form.formError}
      onClose={onClose}
      onSubmit={form.onSubmit(
        (v) => ({
          ...(!v.code.trim() && { code: 'Enter the program code' }),
          ...(!v.name.trim() && { name: 'Enter the program name' }),
          ...(!v.department.trim() && { department: 'Enter the department' }),
        }),
        async (v) => {
          const data = {
            code: v.code.trim().toUpperCase(),
            name: v.name.trim(),
            department: v.department.trim(),
            description: v.description.trim(),
          };
          onSaved(
            program
              ? await updateProgram.mutateAsync({ id: program.id, data })
              : await createProgram.mutateAsync(data),
          );
          onClose();
        },
      )}
    >
      <Input label="Code" required helperText="For example BSCS" {...form.field('code')} />
      <Input label="Name" required {...form.field('name')} />
      <Input label="Department" required {...form.field('department')} />
      <Textarea label="Description" {...form.field('description')} />
    </FormDialog>
  );
};
