import type { FC } from 'react';
import { FieldRow, FormDialog, Input, Select } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { fullName } from '../../utils';
import { useTerms } from '../terms/useTerms';
import { useInstructors } from '../users/useUsers';
import { CourseSearchSelect } from '../courses/CourseSearchSelect';
import { useCreateOffering, useOfferings, useUpdateOffering } from './useOfferings';
import type { CourseOffering } from '../../types';

export interface OfferingFormModalProps {
  offering: CourseOffering | null;
  defaultTermId?: string;
  onClose: () => void;
  onSaved: (offering: CourseOffering) => void;
}

const SCHEDULES = [
  ...['07:30 - 09:00', '09:30 - 11:00', '13:00 - 14:30', '15:30 - 17:00'].map((t) => `MWF ${t}`),
  ...['08:00 - 09:30', '10:00 - 11:30', '14:00 - 15:30', '16:00 - 17:30'].map((t) => `TTH ${t}`),
  'Sat 08:00 - 11:00',
  'Sat 13:00 - 16:00',
];

const Suggestions = ({ id, values }: { id: string; values: string[] }) => (
  <datalist id={id}>
    {values.map((v) => (
      <option key={v} value={v} />
    ))}
  </datalist>
);

const distinct = (values: (string | null | undefined)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort();

export const OfferingFormModal: FC<OfferingFormModalProps> = ({
  offering,
  defaultTermId,
  onClose,
  onSaved,
}) => {
  const createOffering = useCreateOffering();
  const updateOffering = useUpdateOffering();
  const { data: terms = [] } = useTerms();
  const { data: instructors = [] } = useInstructors();
  const form = useForm({
    courseId: offering?.courseId ?? '',
    termId: offering?.termId ?? defaultTermId ?? '',
    section: offering?.section ?? '',
    instructorId: offering?.instructorId ?? '',
    capacity: String(offering?.capacity ?? 40),
    schedule: offering?.schedule ?? '',
    room: offering?.room ?? '',
  });
  type Values = typeof form.values;
  const { termId } = form.values;
  const { data: existing } = useOfferings({ termId, limit: 100 }, !!termId);

  // A deactivated instructor still shows on the sections they already hold
  const people = instructors.map((i) => ({ value: i.id, label: i.name }));
  const holder = offering?.instructor;
  if (holder && !people.some((p) => p.value === holder.id)) {
    people.push({ value: holder.id, label: `${fullName(holder)} (inactive)` });
  }

  const validate = (v: Values) => {
    const errors: Record<string, string> = {};
    const capacity = Number(v.capacity);
    // The API allows one section of a course per term
    const taken = existing?.data.find((o) => o.courseId === v.courseId && o.id !== offering?.id);
    if (!v.courseId) errors.courseId = 'Choose a course';
    else if (taken) {
      errors.courseId = `${taken.course.code} already has section ${taken.section} in this term`;
    }
    if (!v.termId) errors.termId = 'Choose a term';
    if (!v.section.trim()) errors.section = 'Enter the section';
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 200) {
      errors.capacity = 'Enter a whole number from 1 to 200';
    } else if (offering && capacity < offering.enrolledCount) {
      errors.capacity = `${offering.enrolledCount} students are already enrolled`;
    }
    return errors;
  };

  const save = async (v: Values) => {
    const shared = {
      courseId: v.courseId,
      termId: v.termId,
      section: v.section.trim().toUpperCase(),
      capacity: Number(v.capacity),
      schedule: v.schedule.trim(),
      room: v.room.trim(),
    };
    onSaved(
      offering
        ? await updateOffering.mutateAsync({
            id: offering.id,
            data: { ...shared, instructorId: v.instructorId || null },
          })
        : await createOffering.mutateAsync({
            ...shared,
            instructorId: v.instructorId || undefined,
          }),
    );
    onClose();
  };

  return (
    <FormDialog
      title={offering ? `Edit ${offering.course.code} ${offering.section}` : 'Add a section'}
      size="lg"
      submitText={offering ? 'Save changes' : 'Add section'}
      isSaving={form.isSaving}
      error={form.formError}
      onSubmit={form.onSubmit(validate, save)}
      onClose={onClose}
    >
      <CourseSearchSelect
        id="courseId"
        label="Course"
        required
        value={form.values.courseId}
        onChange={(id) => form.setValue('courseId', id)}
        error={form.errors.courseId}
      />
      <FieldRow>
        <Select
          label="Term"
          required
          placeholder="Choose a term"
          options={terms.map((t) => ({ value: t.id, label: t.name }))}
          {...form.field('termId')}
        />
        <Input
          label="Section"
          required
          list="section-options"
          helperText="For example CS-1A"
          {...form.field('section')}
        />
        <Select
          label="Instructor"
          options={[{ value: '', label: 'Not assigned yet' }, ...people]}
          {...form.field('instructorId')}
        />
        <Input label="Seats" type="number" min={1} max={200} required {...form.field('capacity')} />
        <Input
          label="Schedule"
          list="schedule-options"
          helperText="Pick a common slot or type your own"
          {...form.field('schedule')}
        />
        <Input
          label="Room"
          list="room-options"
          helperText="Rooms already in use are suggested"
          {...form.field('room')}
        />
      </FieldRow>
      <Suggestions id="schedule-options" values={SCHEDULES} />
      <Suggestions
        id="section-options"
        values={distinct(existing?.data.map((o) => o.section) ?? [])}
      />
      <Suggestions id="room-options" values={distinct(existing?.data.map((o) => o.room) ?? [])} />
    </FormDialog>
  );
};
