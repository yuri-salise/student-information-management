import { useState, useEffect, useRef, type FC, type FormEvent, type ChangeEvent } from 'react';
import { AlertCircle, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useCreateUser, useUpdateUser } from './useUsers';
import { useAuth } from '../../context/AuthContext';
import type { UserDetails, UserRole } from '../../types';

export interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: UserDetails | null;
  defaultRole?: UserRole;
  onSuccess?: (user: UserDetails) => void;
}

interface FormDataState {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  password: string;
  isActive: boolean;
}

const initialFormData: FormDataState = {
  firstName: '',
  lastName: '',
  email: '',
  role: 'INSTRUCTOR',
  password: '',
  isActive: true,
};

export const UserFormModal: FC<UserFormModalProps> = ({
  isOpen,
  onClose,
  user,
  defaultRole = 'INSTRUCTOR',
  onSuccess,
}) => {
  const { user: currentUser } = useAuth();
  const isEditMode = !!user;

  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const effectiveDefaultRole: UserRole =
    currentUser?.role !== 'ADMIN' && (defaultRole === 'REGISTRAR' || defaultRole === 'ADMIN')
      ? 'INSTRUCTOR'
      : defaultRole;

  const [formData, setFormData] = useState<FormDataState>({
    ...initialFormData,
    role: effectiveDefaultRole,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const prevUserIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;
    const isUserChanging = isOpen && user?.id !== prevUserIdRef.current;

    if (isTransitioningToOpen || isUserChanging) {
      if (user) {
        setFormData({
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          email: user.email || '',
          role: user.role || 'INSTRUCTOR',
          password: '',
          isActive: user.isActive ?? true,
        });
      } else {
        setFormData({
          ...initialFormData,
          role: effectiveDefaultRole,
        });
      }
      setShowPassword(false);
      setFieldErrors({});
      setConflictError(null);
      setGeneralError(null);
    }

    prevOpenRef.current = isOpen;
    prevUserIdRef.current = user?.id;
  }, [isOpen, user, defaultRole]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (conflictError) setConflictError(null);
    if (generalError) setGeneralError(null);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.firstName.trim()) {
      errors.firstName = 'First name is required.';
    }
    if (!formData.lastName.trim()) {
      errors.lastName = 'Last name is required.';
    }
    if (!formData.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!isEditMode) {
      if (!formData.password) {
        errors.password = 'Initial password is required.';
      } else if (formData.password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      }
    } else if (formData.password && formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters if updating.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    setGeneralError(null);

    if (!validate()) return;

    try {
      if (isEditMode && user) {
        const payload: any = {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim().toLowerCase(),
          role: formData.role,
          isActive: formData.isActive,
        };
        if (formData.password) {
          payload.password = formData.password;
        }

        const updated = await updateMutation.mutateAsync({
          id: user.id,
          data: payload,
        });
        onSuccess?.(updated);
        onClose();
      } else {
        const created = await createMutation.mutateAsync({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim().toLowerCase(),
          role: formData.role,
          password: formData.password,
          isActive: formData.isActive,
        });
        onSuccess?.(created);
        onClose();
      }
    } catch (err: any) {
      if (err instanceof AppError) {
        if (err.statusCode === 409) {
          setConflictError(err.message || 'A user with this email address already exists.');
        } else if (err.statusCode === 422 && err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        } else if (err.statusCode === 403) {
          setGeneralError(err.message || 'You do not have permission to perform this action.');
        } else {
          setGeneralError(err.message || 'An unexpected error occurred. Please try again.');
        }
      } else {
        setGeneralError('Network error or server unavailable. Please try again.');
      }
    }
  };

  // Role options filter: only ADMIN can assign REGISTRAR or ADMIN role
  const roleOptions: { value: UserRole; label: string }[] = [
    { value: 'INSTRUCTOR', label: 'Instructor / Faculty' },
    { value: 'STUDENT', label: 'Student' },
    ...(currentUser?.role === 'ADMIN'
      ? [
          { value: 'REGISTRAR' as UserRole, label: 'Registrar / Staff' },
          { value: 'ADMIN' as UserRole, label: 'Administrator' },
        ]
      : []),
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit User Account' : 'Create User Account'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {conflictError && (
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-flame-dark/20 border border-flame/40 text-flame text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{conflictError}</div>
          </div>
        )}

        {generalError && (
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-garnet-dark/20 border border-garnet/40 text-rose-300 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1">{generalError}</div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="First Name"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            placeholder="e.g. Alan"
            required
            error={fieldErrors.firstName}
          />

          <Input
            label="Last Name"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            placeholder="e.g. Turing"
            required
            error={fieldErrors.lastName}
          />
        </div>

        <Input
          label="Email Address"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="e.g. alan.turing@sims.edu"
          required
          error={fieldErrors.email}
          helperText="Used for system authentication and notifications."
        />

        <div className="grid grid-cols-2 gap-4 items-start">
          <Select
            label="System Role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            options={roleOptions}
            required
            error={fieldErrors.role}
          />

          <div className="pt-7">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
                className="w-4 h-4 rounded border-maroon/60 bg-maroon-dark text-flame focus:ring-flame"
              />
              <span className="text-sm font-medium text-champagne">Account is Active</span>
            </label>
            <p className="text-xs text-champagne/60 mt-1 pl-6">
              Inactive accounts cannot log into the portal.
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-champagne">
            {isEditMode ? 'New Password (leave blank to keep current)' : 'Account Password'}
            {!isEditMode && <span className="text-flame ml-1">*</span>}
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder={isEditMode ? '••••••••' : 'Enter secure password (min 6 chars)'}
              required={!isEditMode}
              className={`w-full px-3.5 py-2 pr-10 rounded-lg bg-maroon-dark/60 border ${
                fieldErrors.password ? 'border-flame' : 'border-maroon/60'
              } text-champagne placeholder-champagne/40 focus:outline-none focus:ring-1 focus:ring-flame text-sm`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-champagne/60 hover:text-champagne transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="text-xs text-flame mt-1">{fieldErrors.password}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-maroon/60">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isEditMode ? 'Save Changes' : 'Create Account'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
