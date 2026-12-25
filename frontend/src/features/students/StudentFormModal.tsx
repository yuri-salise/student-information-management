import type { FC } from 'react';
import { Checkbox, FieldRow, FormDialog, Input, Select } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { usePrograms } from '../programs/usePrograms';
import { useCreateStudent, useUpdateStudent } from './useStudents';
import type { Student, StudentStatus } from '../../types';

export interface StudentFormModalProps {
  student: Student | null;
  onClose: () => void;
  onSaved: (student: Student) => void;
}

const required = {
  studentNumber: 'Enter the student number',
  firstName: 'Enter the first name',
  lastName: 'Enter the last name',
  email: 'Enter the email address',
  programId: 'Choose a program',
} as const;

export const StudentFormModal: FC<StudentFormModalProps> = ({ student, onClose, onSaved }) => {
  const { data: programs = [], isLoading } = usePrograms();
  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();

  const form = useForm({
    studentNumber: student?.studentNumber ?? '',
    firstName: student?.firstName ?? '',
    lastName: student?.lastName ?? '',
    email: student?.email ?? '',
    programId: student?.programId ?? '',
    yearLevel: String(student?.yearLevel ?? 1),
    status: student?.status ?? 'ACTIVE',
    contactNumber: student?.contactNumber ?? '',
    gender: student?.gender ?? '',
    dateOfBirth: student?.dateOfBirth?.slice(0, 10) ?? '',
    address: student?.address ?? '',
    withLogin: '',
    portalPassword: '',
  });
  type Values = typeof form.values;

  const validate = (v: Values) => {
    const errors: Record<string, string> = {};
    for (const [key, message] of Object.entries(required)) {
      if (!v[key as keyof typeof required].trim()) errors[key] = message;
    }
    if (v.withLogin && v.portalPassword.length < 6) {
      errors.portalPassword = 'Use at least 6 characters';
    }
    return errors;
  };

  const save = async (v: Values) => {
    const shared = {
      studentNumber: v.studentNumber.trim(),
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      email: v.email.trim().toLowerCase(),
      yearLevel: Number(v.yearLevel),
      programId: v.programId,
      status: v.status as StudentStatus,
      contactNumber: v.contactNumber.trim(),
      gender: v.gender,
      address: v.address.trim(),
    };
    const saved = student
      ? await updateStudent.mutateAsync({
          id: student.id,
          data: { ...shared, dateOfBirth: v.dateOfBirth || null },
        })
      : await createStudent.mutateAsync({
          ...shared,
          dateOfBirth: v.dateOfBirth || undefined,
          createPortalAccount: !!v.withLogin,
          portalPassword: v.withLogin ? v.portalPassword : undefined,
        });
    onSaved(saved);
    onClose();
  };

  return (
    <FormDialog
      title={student ? 'Edit student' : 'Add a student'}
      size="lg"
      submitText={student ? 'Save changes' : 'Add student'}
      isSaving={form.isSaving}
      error={form.formError}
      onSubmit={form.onSubmit(validate, save)}
      onClose={onClose}
    >
      <FieldRow>
        <Input label="First name" required {...form.field('firstName')} />
        <Input label="Last name" required {...form.field('lastName')} />
        <Input
          label="Student number"
          required
          helperText="For example 2026-00101"
          {...form.field('studentNumber')}
        />
        <Input label="Email" type="email" required {...form.field('email')} />
        <Select
          label="Program"
          required
          disabled={isLoading}
          placeholder={isLoading ? 'Loading programs' : 'Choose a program'}
          options={programs.map((p) => ({ value: p.id, label: `${p.code}, ${p.name}` }))}
          {...form.field('programId')}
        />
        <Select
          label="Year level"
          required
          options={[1, 2, 3, 4, 5].map((y) => ({ value: y, label: `Year ${y}` }))}
          {...form.field('yearLevel')}
        />
        <Select
          label="Status"
          required
          options={[
            { value: 'ACTIVE', label: 'Active' },
            { value: 'INACTIVE', label: 'Inactive' },
            { value: 'GRADUATED', label: 'Graduated' },
            { value: 'SUSPENDED', label: 'Suspended' },
          ]}
          {...form.field('status')}
        />
        <Input label="Contact number" type="tel" {...form.field('contactNumber')} />
        <Input label="Date of birth" type="date" {...form.field('dateOfBirth')} />
        <Select
          label="Gender"
          options={[
            { value: '', label: 'Not recorded' },
            ...['Female', 'Male', 'Non-Binary', 'Other', 'Prefer not to say'].map((g) => ({
              value: g,
              label: g,
            })),
          ]}
          {...form.field('gender')}
        />
      </FieldRow>
      <Input label="Address" {...form.field('address')} />

      {!student && (
        <div className="space-y-4 border-t border-line pt-4">
          <Checkbox
            label="Create a login now"
            hint="The student signs in with the email above and can see only their own record."
            checked={!!form.values.withLogin}
            onChange={(on) => form.setValue('withLogin', on ? 'yes' : '')}
          />
          {form.values.withLogin && (
            <Input
              label="First password"
              type="password"
              required
              autoComplete="new-password"
              helperText="At least 6 characters. Give it to the student in person."
              {...form.field('portalPassword')}
            />
          )}
        </div>
      )}
    </FormDialog>
  );
};
