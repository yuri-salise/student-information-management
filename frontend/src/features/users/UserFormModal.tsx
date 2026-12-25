import type { FC } from 'react';
import { Checkbox, FieldRow, FormDialog, Input, Select } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useForm } from '../../hooks/useForm';
import { ROLE_LABELS } from '../../utils';
import { useCreateUser, useUpdateUser } from './useUsers';
import type { UserDetails, UserRole } from '../../types';

export interface UserFormModalProps {
  user: UserDetails | null;
  onClose: () => void;
  onSaved: (user: UserDetails) => void;
}

export const UserFormModal: FC<UserFormModalProps> = ({ user, onClose, onSaved }) => {
  const { user: currentUser } = useAuth();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const form = useForm({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'INSTRUCTOR',
    password: '',
    active: (user?.isActive ?? true) ? 'yes' : '',
  });
  type Values = typeof form.values;

  // Only an administrator may hand out administrator or registrar access
  const roles = (Object.keys(ROLE_LABELS) as UserRole[]).filter(
    (role) =>
      currentUser?.role === 'ADMIN' ||
      role === 'INSTRUCTOR' ||
      role === 'STUDENT' ||
      role === user?.role,
  );

  const validate = (v: Values) => {
    const errors: Record<string, string> = {};
    if (!v.firstName.trim()) errors.firstName = 'Enter the first name';
    if (!v.lastName.trim()) errors.lastName = 'Enter the last name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
      errors.email = 'Enter a full email address';
    }
    if ((!user || v.password) && v.password.length < 6) {
      errors.password = 'Use at least 6 characters';
    }
    return errors;
  };

  const save = async (v: Values) => {
    const shared = {
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      email: v.email.trim().toLowerCase(),
      role: v.role as UserRole,
      isActive: !!v.active,
    };
    const saved = user
      ? await updateUser.mutateAsync({
          id: user.id,
          data: { ...shared, password: v.password || undefined },
        })
      : await createUser.mutateAsync({ ...shared, password: v.password });
    onSaved(saved);
    onClose();
  };

  return (
    <FormDialog
      title={user ? 'Edit user' : 'Add a user'}
      submitText={user ? 'Save changes' : 'Add user'}
      isSaving={form.isSaving}
      error={form.formError}
      onSubmit={form.onSubmit(validate, save)}
      onClose={onClose}
    >
      <FieldRow>
        <Input label="First name" required {...form.field('firstName')} />
        <Input label="Last name" required {...form.field('lastName')} />
      </FieldRow>
      <Input label="Email" type="email" required {...form.field('email')} />
      <Select
        label="Role"
        required
        helperText={
          form.values.role === 'STUDENT' && !user
            ? "Use the email on the student's record, so the login is linked to it."
            : undefined
        }
        options={roles.map((role) => ({ value: role, label: ROLE_LABELS[role] }))}
        {...form.field('role')}
      />
      <Input
        label={user ? 'New password' : 'First password'}
        type="password"
        required={!user}
        autoComplete="new-password"
        helperText={user ? 'Leave empty to keep the current one.' : 'At least 6 characters.'}
        {...form.field('password')}
      />
      <Checkbox
        label="Can sign in"
        checked={!!form.values.active}
        disabled={user?.id === currentUser?.id}
        onChange={(on) => form.setValue('active', on ? 'yes' : '')}
      />
    </FormDialog>
  );
};
