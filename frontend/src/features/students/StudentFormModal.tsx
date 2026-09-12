import { useState, useEffect, useRef, type FC, type FormEvent, type ChangeEvent } from 'react';
import { AlertCircle, AlertTriangle, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useCreateStudent, useUpdateStudent, usePrograms } from './useStudents';
import type { Student, StudentStatus } from '../../types/student';

export interface StudentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  student?: Student | null;
  onSuccess?: (student: Student) => void;
}

interface FormDataState {
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  programId: string;
  yearLevel: number;
  status: StudentStatus;
  contactNumber: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  createPortalAccount: boolean;
  portalPassword: string;
}

const initialFormData: FormDataState = {
  studentNumber: '',
  firstName: '',
  lastName: '',
  email: '',
  programId: '',
  yearLevel: 1,
  status: 'ACTIVE',
  contactNumber: '',
  gender: '',
  dateOfBirth: '',
  address: '',
  createPortalAccount: false,
  portalPassword: '',
};

const formatDateForInput = (val?: string | null): string => {
  if (!val) return '';
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
};

const yearLevelOptions = [
  { value: 1, label: 'Year 1 (Freshman)' },
  { value: 2, label: 'Year 2 (Sophomore)' },
  { value: 3, label: 'Year 3 (Junior)' },
  { value: 4, label: 'Year 4 (Senior)' },
  { value: 5, label: 'Year 5 (5th Year)' },
];

const statusOptions: { value: StudentStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'GRADUATED', label: 'Graduated' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

const genderOptions = [
  { value: '', label: 'Select gender...' },
  { value: 'Female', label: 'Female' },
  { value: 'Male', label: 'Male' },
  { value: 'Non-Binary', label: 'Non-Binary' },
  { value: 'Other', label: 'Other' },
  { value: 'Prefer not to say', label: 'Prefer not to say' },
];

export const StudentFormModal: FC<StudentFormModalProps> = ({
  isOpen,
  onClose,
  student,
  onSuccess,
}) => {
  const isEditMode = !!student;
  const { data: programs = [], isLoading: isProgramsLoading } = usePrograms();

  const createStudentMutation = useCreateStudent();
  const updateStudentMutation = useUpdateStudent();
  const isSubmitting = createStudentMutation.isPending || updateStudentMutation.isPending;

  const [formData, setFormData] = useState<FormDataState>(initialFormData);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const prevStudentIdRef = useRef<string | undefined>(undefined);

  // Sync form state only when modal transitions to open or target student changes
  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;
    const isStudentChanging = isOpen && student?.id !== prevStudentIdRef.current;

    if (isTransitioningToOpen || isStudentChanging) {
      if (student) {
        setFormData({
          studentNumber: student.studentNumber || '',
          firstName: student.firstName || '',
          lastName: student.lastName || '',
          email: student.email || '',
          programId: student.programId || '',
          yearLevel: student.yearLevel || 1,
          status: student.status || 'ACTIVE',
          contactNumber: student.contactNumber || '',
          gender: student.gender || '',
          dateOfBirth: formatDateForInput(student.dateOfBirth),
          address: student.address || '',
          createPortalAccount: false,
          portalPassword: '',
        });
      } else {
        setFormData({
          ...initialFormData,
          programId: '',
        });
      }
      setShowPassword(false);
      setFieldErrors({});
      setConflictError(null);
      setGeneralError(null);
    }

    prevOpenRef.current = isOpen;
    prevStudentIdRef.current = student?.id;
  }, [isOpen, student]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Clear field-specific error as user types
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
    if (conflictError) {
      setConflictError(null);
    }
    if (generalError) {
      setGeneralError(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setConflictError(null);
    setGeneralError(null);

    // Client-side validation: collect all missing required field errors simultaneously
    const errors: Record<string, string> = {};
    if (!formData.studentNumber.trim()) {
      errors.studentNumber = 'Student number is required';
    }
    if (!formData.firstName.trim()) {
      errors.firstName = 'First name is required';
    }
    if (!formData.lastName.trim()) {
      errors.lastName = 'Last name is required';
    }
    if (!formData.email.trim()) {
      errors.email = 'Email address is required';
    }
    if (!formData.programId) {
      errors.programId = 'Degree program is required';
    }
    if (!isEditMode && formData.createPortalAccount) {
      if (!formData.portalPassword) {
        errors.portalPassword = 'Initial password is required for portal access';
      } else if (formData.portalPassword.length < 6) {
        errors.portalPassword = 'Password must be at least 6 characters';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      if (isEditMode && student) {
        const updated = await updateStudentMutation.mutateAsync({
          id: student.id,
          data: {
            studentNumber: formData.studentNumber.trim(),
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            email: formData.email.trim().toLowerCase(),
            yearLevel: Number(formData.yearLevel),
            programId: formData.programId,
            status: formData.status,
            contactNumber: formData.contactNumber.trim() || undefined,
            gender: formData.gender.trim() || undefined,
            dateOfBirth: formData.dateOfBirth
              ? new Date(formData.dateOfBirth).toISOString()
              : undefined,
            address: formData.address.trim() || undefined,
          },
        });
        onSuccess?.(updated);
        onClose();
      } else {
        const created = await createStudentMutation.mutateAsync({
          studentNumber: formData.studentNumber.trim(),
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim().toLowerCase(),
          yearLevel: Number(formData.yearLevel),
          programId: formData.programId,
          status: formData.status,
          contactNumber: formData.contactNumber.trim() || undefined,
          gender: formData.gender.trim() || undefined,
          dateOfBirth: formData.dateOfBirth
            ? new Date(formData.dateOfBirth).toISOString()
            : undefined,
          address: formData.address.trim() || undefined,
          createPortalAccount: formData.createPortalAccount,
          portalPassword: formData.createPortalAccount ? formData.portalPassword : undefined,
        });
        onSuccess?.(created);
        onClose();
      }
    } catch (err: unknown) {
      if (err instanceof AppError) {
        if (err.statusCode === 422) {
          // Map backend field errors directly to inputs without wiping user values
          if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
            setFieldErrors(err.fieldErrors);
            if (err.fieldErrors['_general']) {
              setGeneralError(err.fieldErrors['_general']);
            }
          } else {
            setGeneralError(err.message || 'Validation failed. Please review your input.');
          }
        } else if (err.statusCode === 409) {
          // Conflict: Student number or email already in use
          setConflictError(
            err.message || 'Conflict: Student number or email is already registered in the system.',
          );
        } else {
          setGeneralError(err.message || 'An unexpected error occurred while saving.');
        }
      } else if (err instanceof Error) {
        setGeneralError(err.message);
      } else {
        setGeneralError('An unexpected server error occurred. Please try again.');
      }
    }
  };

  const programOptions = [
    { value: '', label: 'Select degree program...', disabled: true },
    ...programs.map((p) => ({
      value: p.id,
      label: `${p.code} — ${p.name}`,
    })),
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={isEditMode ? 'Edit Student Record' : 'Register New Student'}
      description={
        isEditMode
          ? `Update academic details and institutional record for ${student.studentNumber}.`
          : 'Create an authoritative institutional record for a newly enrolled student.'
      }
      closeOnClickOutside={!isSubmitting}
      closeOnEsc={!isSubmitting}
      showCloseButton={!isSubmitting}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="student-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
          >
            {isEditMode ? 'Save Changes' : 'Create Student'}
          </Button>
        </>
      }
    >
      <form id="student-form" onSubmit={handleSubmit} className="space-y-4">
        {/* 409 Conflict Alert */}
        {conflictError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <span className="font-bold block text-amber-800 dark:text-amber-300">Duplicate Record Conflict (409)</span>
              <span>{conflictError}</span>
            </div>
          </div>
        )}

        {/* General Error Alert */}
        {generalError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-200 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <span className="font-bold block text-rose-800 dark:text-rose-300">Action Failed</span>
              <span>{generalError}</span>
            </div>
          </div>
        )}

        {/* Primary Academic Identifiers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            id="studentNumber"
            name="studentNumber"
            label="Student ID Number"
            placeholder="e.g. 2024-00101"
            required
            value={formData.studentNumber}
            onChange={handleChange}
            error={fieldErrors['studentNumber']}
            helperText="Unique institutional ID"
            disabled={isSubmitting}
          />

          <Select
            id="programId"
            name="programId"
            label="Degree Program"
            required
            options={programOptions}
            value={formData.programId}
            onChange={handleChange}
            error={fieldErrors['programId']}
            disabled={isSubmitting || isProgramsLoading}
            helperText={isProgramsLoading ? 'Loading programs...' : undefined}
          />
        </div>

        {/* Name Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            id="firstName"
            name="firstName"
            label="First Name"
            placeholder="e.g. Maria"
            required
            value={formData.firstName}
            onChange={handleChange}
            error={fieldErrors['firstName']}
            disabled={isSubmitting}
          />

          <Input
            id="lastName"
            name="lastName"
            label="Last Name"
            placeholder="e.g. Santos"
            required
            value={formData.lastName}
            onChange={handleChange}
            error={fieldErrors['lastName']}
            disabled={isSubmitting}
          />
        </div>

        {/* Email & Year Level */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            id="email"
            name="email"
            type="email"
            label="Institutional Email"
            placeholder="e.g. maria.santos@sims.edu"
            required
            value={formData.email}
            onChange={handleChange}
            error={fieldErrors['email']}
            disabled={isSubmitting}
          />

          <Select
            id="yearLevel"
            name="yearLevel"
            label="Year Level"
            required
            options={yearLevelOptions}
            value={formData.yearLevel}
            onChange={handleChange}
            error={fieldErrors['yearLevel']}
            disabled={isSubmitting}
          />
        </div>

        {/* Status & Contact Number */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            id="status"
            name="status"
            label="Academic Status"
            required
            options={statusOptions}
            value={formData.status}
            onChange={handleChange}
            error={fieldErrors['status']}
            disabled={isSubmitting}
          />

          <Input
            id="contactNumber"
            name="contactNumber"
            label="Contact Number"
            placeholder="e.g. +63 917 123 4567"
            value={formData.contactNumber}
            onChange={handleChange}
            error={fieldErrors['contactNumber']}
            disabled={isSubmitting}
          />
        </div>

        {/* Date of Birth & Gender */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            label="Date of Birth"
            value={formData.dateOfBirth}
            onChange={handleChange}
            error={fieldErrors['dateOfBirth']}
            disabled={isSubmitting}
          />

          <Select
            id="gender"
            name="gender"
            label="Gender Identity"
            options={genderOptions}
            value={formData.gender}
            onChange={handleChange}
            error={fieldErrors['gender']}
            disabled={isSubmitting}
          />
        </div>

        {/* Address */}
        <div>
          <Input
            id="address"
            name="address"
            label="Residential Address"
            placeholder="e.g. 123 Academic Way, Sampaloc, Manila"
            value={formData.address}
            onChange={handleChange}
            error={fieldErrors['address']}
            disabled={isSubmitting}
          />
        </div>

        {/* Portal Login Account Provisioning (Create mode only) */}
        {!isEditMode && (
          <div className="p-4 rounded-xl bg-canvas-surface/60 border border-maroon/60 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <label className="text-sm font-semibold text-champagne flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="createPortalAccount"
                  checked={formData.createPortalAccount}
                  onChange={handleChange}
                  className="w-4 h-4 mt-0.5 rounded border-maroon/60 bg-maroon-dark text-flame focus:ring-flame"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-champagne">
                    <ShieldCheck className="w-4 h-4 text-flame" />
                    <span>Provision Student Portal Login Account</span>
                  </div>
                  <p className="text-xs text-champagne/60 font-normal mt-0.5">
                    Creates login credentials with the student's email so they can access the student portal.
                  </p>
                </div>
              </label>
            </div>

            {formData.createPortalAccount && (
              <div className="pt-2 border-t border-maroon/40 space-y-1">
                <label className="block text-xs font-medium text-champagne">
                  Initial Portal Password <span className="text-flame">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="portalPassword"
                    value={formData.portalPassword}
                    onChange={handleChange}
                    placeholder="Enter student initial password (min 6 chars)"
                    className={`w-full px-3.5 py-2 pr-10 rounded-lg bg-maroon-dark/60 border ${
                      fieldErrors['portalPassword'] ? 'border-flame' : 'border-maroon/60'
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
                {fieldErrors['portalPassword'] && (
                  <p className="text-xs text-flame">{fieldErrors['portalPassword']}</p>
                )}
              </div>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
};
