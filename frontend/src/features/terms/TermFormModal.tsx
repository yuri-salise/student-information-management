import { useState, useEffect, useRef, type FC, type FormEvent, type ChangeEvent } from 'react';
import { AlertCircle, AlertTriangle, Calendar } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useCreateTerm, useUpdateTerm } from './useTerms';
import type { AcademicTerm } from '../../types';

export interface TermFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  term?: AcademicTerm | null;
  onSuccess?: (term: AcademicTerm) => void;
}

interface FormDataState {
  code: string;
  name: string;
  academicYear: string;
  semester: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

const initialFormData: FormDataState = {
  code: '',
  name: '',
  academicYear: '',
  semester: '1st',
  startDate: '',
  endDate: '',
  isCurrent: false,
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

const semesterOptions = [
  { value: '1st', label: '1st Semester' },
  { value: '2nd', label: '2nd Semester' },
  { value: 'Summer', label: 'Summer Term' },
  { value: 'Midyear', label: 'Midyear Term' },
];

export const TermFormModal: FC<TermFormModalProps> = ({
  isOpen,
  onClose,
  term,
  onSuccess,
}) => {
  const isEditMode = !!term;
  const createTermMutation = useCreateTerm();
  const updateTermMutation = useUpdateTerm();
  const isSubmitting = createTermMutation.isPending || updateTermMutation.isPending;

  const [formData, setFormData] = useState<FormDataState>(initialFormData);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const prevTermIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;
    const isTermChanging = isOpen && term?.id !== prevTermIdRef.current;

    if (isTransitioningToOpen || isTermChanging) {
      if (term) {
        setFormData({
          code: term.code || '',
          name: term.name || '',
          academicYear: term.academicYear || '',
          semester: term.semester || '1st',
          startDate: formatDateForInput(term.startDate),
          endDate: formatDateForInput(term.endDate),
          isCurrent: term.isCurrent ?? false,
        });
      } else {
        setFormData(initialFormData);
      }
      setFieldErrors({});
      setConflictError(null);
      setGeneralError(null);
    }

    prevOpenRef.current = isOpen;
    prevTermIdRef.current = term?.id;
  }, [isOpen, term]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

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

    const errors: Record<string, string> = {};
    if (!formData.code.trim()) {
      errors.code = 'Term code is required';
    }
    if (!formData.name.trim()) {
      errors.name = 'Term name is required';
    }
    if (!formData.academicYear.trim()) {
      errors.academicYear = 'Academic year is required';
    }
    if (!formData.semester.trim()) {
      errors.semester = 'Semester is required';
    }
    if (!formData.startDate) {
      errors.startDate = 'Start date is required';
    }
    if (!formData.endDate) {
      errors.endDate = 'End date is required';
    }
    if (formData.startDate && formData.endDate && formData.startDate > formData.endDate) {
      errors.endDate = 'End date cannot precede start date';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      code: formData.code.trim(),
      name: formData.name.trim(),
      academicYear: formData.academicYear.trim(),
      semester: formData.semester.trim(),
      startDate: new Date(`${formData.startDate}T00:00:00.000Z`).toISOString(),
      endDate: new Date(`${formData.endDate}T00:00:00.000Z`).toISOString(),
      isCurrent: formData.isCurrent,
    };

    try {
      if (isEditMode && term) {
        const updated = await updateTermMutation.mutateAsync({
          id: term.id,
          data: payload,
        });
        onSuccess?.(updated);
        onClose();
      } else {
        const created = await createTermMutation.mutateAsync(payload);
        onSuccess?.(created);
        onClose();
      }
    } catch (err: unknown) {
      if (err instanceof AppError) {
        if (err.statusCode === 422) {
          if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
            setFieldErrors(err.fieldErrors);
            if (err.fieldErrors['_general']) {
              setGeneralError(err.fieldErrors['_general']);
            }
          } else {
            setGeneralError(err.message || 'Validation failed. Please review your input.');
          }
        } else if (err.statusCode === 409) {
          setConflictError(err.message || 'Conflict: Term code is already registered.');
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={isEditMode ? 'Edit Academic Term' : 'Create Academic Term'}
      description={
        isEditMode
          ? `Modify academic calendar dates and active status for ${term.code}.`
          : 'Define a new academic term, calendar scheduling window, and active designation.'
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
            form="term-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
          >
            {isEditMode ? 'Save Changes' : 'Create Term'}
          </Button>
        </>
      }
    >
      <form id="term-form" onSubmit={handleSubmit} className="space-y-4">
        {conflictError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <span className="font-bold block text-amber-800 dark:text-amber-300">Duplicate Term Code (409)</span>
              <span>{conflictError}</span>
            </div>
          </div>
        )}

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="code"
            name="code"
            label="Term Code"
            placeholder="e.g. 2024-2025-1S"
            required
            value={formData.code}
            onChange={handleChange}
            error={fieldErrors['code']}
            helperText="e.g. 2024-2025-1S, 2024-2025-2S"
            disabled={isSubmitting}
          />

          <Input
            id="academicYear"
            name="academicYear"
            label="Academic Year"
            placeholder="e.g. 2024-2025"
            required
            value={formData.academicYear}
            onChange={handleChange}
            error={fieldErrors['academicYear']}
            helperText="Format: YYYY-YYYY"
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="name"
            name="name"
            label="Descriptive Name"
            placeholder="e.g. 1st Semester A.Y. 2024-2025"
            required
            value={formData.name}
            onChange={handleChange}
            error={fieldErrors['name']}
            disabled={isSubmitting}
          />

          <Select
            id="semester"
            name="semester"
            label="Semester Period"
            required
            options={semesterOptions}
            value={formData.semester}
            onChange={handleChange}
            error={fieldErrors['semester']}
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="startDate"
            name="startDate"
            type="date"
            label="Start Date"
            required
            value={formData.startDate}
            onChange={handleChange}
            error={fieldErrors['startDate']}
            disabled={isSubmitting}
          />

          <Input
            id="endDate"
            name="endDate"
            type="date"
            label="End Date"
            required
            value={formData.endDate}
            onChange={handleChange}
            error={fieldErrors['endDate']}
            disabled={isSubmitting}
          />
        </div>

        {/* isCurrent Checkbox / Toggle */}
        <div className="p-3.5 bg-canvas-surface/80 rounded-xl border border-garnet/30">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              id="isCurrent"
              name="isCurrent"
              checked={formData.isCurrent}
              onChange={handleChange}
              disabled={isSubmitting}
              className="mt-0.5 w-4 h-4 text-flame rounded border-garnet/60 focus:ring-flame cursor-pointer bg-canvas-surface"
            />
            <div className="text-xs">
              <span className="font-bold text-champagne flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-flame" />
                Designate as Currently Active Term
              </span>
              <p className="text-champagne-muted mt-0.5 leading-relaxed">
                Designating this term as active will automatically mark all other academic terms as
                inactive.
              </p>
            </div>
          </label>
        </div>
      </form>
    </Modal>
  );
};
