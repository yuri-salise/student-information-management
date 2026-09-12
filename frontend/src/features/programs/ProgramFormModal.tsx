import { useState, useEffect, useRef, type FC, type FormEvent, type ChangeEvent } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useCreateProgram, useUpdateProgram } from './usePrograms';
import type { Program } from '../../types';

export interface ProgramFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  program?: Program | null;
  onSuccess?: (program: Program) => void;
}

interface FormDataState {
  code: string;
  name: string;
  department: string;
  description: string;
}

const initialFormData: FormDataState = {
  code: '',
  name: '',
  department: '',
  description: '',
};

export const ProgramFormModal: FC<ProgramFormModalProps> = ({
  isOpen,
  onClose,
  program,
  onSuccess,
}) => {
  const isEditMode = !!program;
  const createProgramMutation = useCreateProgram();
  const updateProgramMutation = useUpdateProgram();
  const isSubmitting = createProgramMutation.isPending || updateProgramMutation.isPending;

  const [formData, setFormData] = useState<FormDataState>(initialFormData);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const prevProgramIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;
    const isProgramChanging = isOpen && program?.id !== prevProgramIdRef.current;

    if (isTransitioningToOpen || isProgramChanging) {
      if (program) {
        setFormData({
          code: program.code || '',
          name: program.name || '',
          department: program.department || '',
          description: program.description || '',
        });
      } else {
        setFormData(initialFormData);
      }
      setFieldErrors({});
      setConflictError(null);
      setGeneralError(null);
    }

    prevOpenRef.current = isOpen;
    prevProgramIdRef.current = program?.id;
  }, [isOpen, program]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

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
      errors.code = 'Program code is required';
    }
    if (!formData.name.trim()) {
      errors.name = 'Program name is required';
    }
    if (!formData.department.trim()) {
      errors.department = 'Department is required';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      if (isEditMode && program) {
        const updated = await updateProgramMutation.mutateAsync({
          id: program.id,
          data: {
            code: formData.code.trim().toUpperCase(),
            name: formData.name.trim(),
            department: formData.department.trim(),
            description: formData.description.trim() || undefined,
          },
        });
        onSuccess?.(updated);
        onClose();
      } else {
        const created = await createProgramMutation.mutateAsync({
          code: formData.code.trim().toUpperCase(),
          name: formData.name.trim(),
          department: formData.department.trim(),
          description: formData.description.trim() || undefined,
        });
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
          setConflictError(err.message || 'Conflict: Program code is already in use.');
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
      title={isEditMode ? 'Edit Degree Program' : 'Register New Degree Program'}
      description={
        isEditMode
          ? `Update degree curriculum specifications for ${program.code}.`
          : 'Create a recognized academic program offering for student enrollment.'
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
            form="program-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
          >
            {isEditMode ? 'Save Changes' : 'Create Program'}
          </Button>
        </>
      }
    >
      <form id="program-form" onSubmit={handleSubmit} className="space-y-4">
        {conflictError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <span className="font-bold block text-amber-800 dark:text-amber-300">Duplicate Program Code (409)</span>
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
            label="Program Code"
            placeholder="e.g. BSCS"
            required
            value={formData.code}
            onChange={handleChange}
            error={fieldErrors['code']}
            helperText="e.g. BSCS, BSIT, BSIS"
            disabled={isSubmitting}
          />

          <Input
            id="department"
            name="department"
            label="Academic Department"
            placeholder="e.g. College of Computer Studies"
            required
            value={formData.department}
            onChange={handleChange}
            error={fieldErrors['department']}
            disabled={isSubmitting}
          />
        </div>

        <Input
          id="name"
          name="name"
          label="Program Name"
          placeholder="e.g. Bachelor of Science in Computer Science"
          required
          value={formData.name}
          onChange={handleChange}
          error={fieldErrors['name']}
          disabled={isSubmitting}
        />

        <div>
          <label
            htmlFor="description"
            className="block text-xs font-semibold uppercase tracking-wider text-champagne-muted mb-1.5"
          >
            Program Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Brief overview of curriculum focus, objectives, and career tracks..."
            value={formData.description}
            onChange={handleChange}
            disabled={isSubmitting}
            className={`w-full px-3.5 py-2 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 disabled:bg-canvas-surface/50 disabled:text-champagne-muted disabled:cursor-not-allowed ${
              fieldErrors['description']
                ? 'border-rose-500 text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/20'
                : 'border-garnet/50 text-champagne bg-canvas-surface focus:border-flame focus:ring-flame/20 placeholder-champagne-muted/50 hover:border-garnet'
            }`}
          />
          {fieldErrors['description'] ? (
            <div
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldErrors['description']}</span>
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-champagne-muted">
              Optional institutional description of program specializations.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
};
