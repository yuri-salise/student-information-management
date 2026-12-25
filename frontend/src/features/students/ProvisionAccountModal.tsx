import type { FC } from 'react';
import { FormDialog, Input } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { fullName } from '../../utils';
import { useProvisionStudentAccount } from '../users/useUsers';
import type { Student } from '../../types';

export interface ProvisionAccountModalProps {
  student: Student;
  onClose: () => void;
  onSaved: () => void;
}

export const ProvisionAccountModal: FC<ProvisionAccountModalProps> = ({
  student,
  onClose,
  onSaved,
}) => {
  const provision = useProvisionStudentAccount();
  const form = useForm({ email: student.email, password: '' });

  return (
    <FormDialog
      title="Create a login"
      description={`${fullName(student)}, ${student.studentNumber}`}
      submitText="Create login"
      isSaving={form.isSaving}
      error={form.formError}
      onClose={onClose}
      onSubmit={form.onSubmit(
        (v) => ({
          ...(!v.email.trim() && { email: 'Enter the email address' }),
          ...(v.password.length < 6 && { password: 'Use at least 6 characters' }),
        }),
        async (v) => {
          await provision.mutateAsync({
            studentId: student.id,
            data: { password: v.password, email: v.email.trim() },
          });
          onSaved();
          onClose();
        },
      )}
    >
      <Input label="Email" type="email" required {...form.field('email')} />
      <Input
        label="First password"
        type="password"
        required
        autoComplete="new-password"
        helperText="At least 6 characters. Give it to the student in person."
        {...form.field('password')}
      />
    </FormDialog>
  );
};
