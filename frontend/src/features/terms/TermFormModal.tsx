import type { FC } from 'react';
import { Checkbox, FieldRow, FormDialog, Input, Select } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { useCreateTerm, useUpdateTerm } from './useTerms';
import type { AcademicTerm } from '../../types';

export interface TermFormModalProps {
  term: AcademicTerm | null;
  onClose: () => void;
  onSaved: (term: AcademicTerm) => void;
}

export const TermFormModal: FC<TermFormModalProps> = ({ term, onClose, onSaved }) => {
  const createTerm = useCreateTerm();
  const updateTerm = useUpdateTerm();
  const form = useForm({
    code: term?.code ?? '',
    name: term?.name ?? '',
    academicYear: term?.academicYear ?? '',
    semester: term?.semester ?? '1st',
    startDate: term?.startDate.slice(0, 10) ?? '',
    endDate: term?.endDate.slice(0, 10) ?? '',
    current: term?.isCurrent ? 'yes' : '',
  });
  type Values = typeof form.values;

  const validate = (v: Values) => {
    const errors: Record<string, string> = {};
    if (!v.code.trim()) errors.code = 'Enter the term code';
    if (!v.name.trim()) errors.name = 'Enter the term name';
    if (!v.academicYear.trim()) errors.academicYear = 'Enter the academic year';
    if (!v.startDate) errors.startDate = 'Choose the first day';
    if (!v.endDate) errors.endDate = 'Choose the last day';
    else if (v.startDate > v.endDate) errors.endDate = 'The last day is before the first day';
    return errors;
  };

  const save = async (v: Values) => {
    const data = {
      code: v.code.trim(),
      name: v.name.trim(),
      academicYear: v.academicYear.trim(),
      semester: v.semester,
      startDate: `${v.startDate}T00:00:00.000Z`,
      endDate: `${v.endDate}T00:00:00.000Z`,
      isCurrent: !!v.current,
    };
    onSaved(
      term
        ? await updateTerm.mutateAsync({ id: term.id, data })
        : await createTerm.mutateAsync(data),
    );
    onClose();
  };

  return (
    <FormDialog
      title={term ? 'Edit term' : 'Add a term'}
      submitText={term ? 'Save changes' : 'Add term'}
      isSaving={form.isSaving}
      error={form.formError}
      onSubmit={form.onSubmit(validate, save)}
      onClose={onClose}
    >
      <Input label="Name" required {...form.field('name')} />
      <FieldRow>
        <Input
          label="Code"
          required
          helperText="For example 2026-2027-1S"
          {...form.field('code')}
        />
        <Input
          label="Academic year"
          required
          helperText="For example 2026-2027"
          {...form.field('academicYear')}
        />
        <Input label="First day" type="date" required {...form.field('startDate')} />
        <Input label="Last day" type="date" required {...form.field('endDate')} />
      </FieldRow>
      <Select
        label="Semester"
        required
        options={['1st', '2nd', 'Summer', 'Midyear'].map((s) => ({ value: s, label: s }))}
        {...form.field('semester')}
      />
      <Checkbox
        label="This is the current term"
        hint="Students can enroll only in the current term. Turning this on replaces the present one."
        checked={!!form.values.current}
        onChange={(on) => form.setValue('current', on ? 'yes' : '')}
      />
    </FormDialog>
  );
};
