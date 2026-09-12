import { useState, useEffect, useMemo, useRef, type FC, type FormEvent, type ChangeEvent } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useCreateCourse, useUpdateCourse } from './useCourses';
import { usePrograms } from '../programs/usePrograms';
import type { Course } from '../../types';

export interface CourseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  course?: Course | null;
  onSuccess?: (course: Course) => void;
}

interface FormDataState {
  code: string;
  title: string;
  credits: number;
  department: string;
  description: string;
}

const initialFormData: FormDataState = {
  code: '',
  title: '',
  credits: 3,
  department: '',
  description: '',
};

export const CourseFormModal: FC<CourseFormModalProps> = ({
  isOpen,
  onClose,
  course,
  onSuccess,
}) => {
  const isEditMode = !!course;
  const createCourseMutation = useCreateCourse();
  const updateCourseMutation = useUpdateCourse();
  const { data: programsData, isLoading: isLoadingPrograms } = usePrograms();
  const isSubmitting = createCourseMutation.isPending || updateCourseMutation.isPending;

  const [formData, setFormData] = useState<FormDataState>(initialFormData);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>();
    if (Array.isArray(programsData)) {
      for (const prog of programsData) {
        if (prog.department && prog.department.trim()) {
          depts.add(prog.department.trim());
        }
      }
    }
    if (course?.department && course.department.trim()) {
      depts.add(course.department.trim());
    }
    return Array.from(depts).sort();
  }, [programsData, course?.department]);

  const prevOpenRef = useRef(false);
  const prevCourseIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;
    const isCourseChanging = isOpen && course?.id !== prevCourseIdRef.current;

    if (isTransitioningToOpen || isCourseChanging) {
      if (course) {
        setFormData({
          code: course.code || '',
          title: course.title || '',
          credits: course.credits ?? 3,
          department: course.department || '',
          description: course.description || '',
        });
      } else {
        setFormData(initialFormData);
      }
      setFieldErrors({});
      setConflictError(null);
      setGeneralError(null);
    }

    prevOpenRef.current = isOpen;
    prevCourseIdRef.current = course?.id;
  }, [isOpen, course]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'credits' ? (value === '' ? '' : Number(value)) : value,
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
      errors.code = 'Course code is required';
    }
    if (!formData.title.trim()) {
      errors.title = 'Course title is required';
    }
    if (formData.credits === undefined || formData.credits === null || isNaN(Number(formData.credits))) {
      errors.credits = 'Credits is required';
    } else if (Number(formData.credits) < 1 || Number(formData.credits) > 10) {
      errors.credits = 'Credits must be between 1 and 10';
    }
    if (!formData.department.trim()) {
      errors.department = 'Department is required';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      if (isEditMode && course) {
        const updated = await updateCourseMutation.mutateAsync({
          id: course.id,
          data: {
            code: formData.code.trim().toUpperCase(),
            title: formData.title.trim(),
            credits: Number(formData.credits),
            department: formData.department.trim(),
            description: formData.description.trim() || undefined,
          },
        });
        onSuccess?.(updated);
        onClose();
      } else {
        const created = await createCourseMutation.mutateAsync({
          code: formData.code.trim().toUpperCase(),
          title: formData.title.trim(),
          credits: Number(formData.credits),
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
          setConflictError(err.message || 'Conflict: Course code is already in use.');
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
      title={isEditMode ? 'Edit Course Details' : 'Add New Course to Catalog'}
      description={
        isEditMode
          ? `Modify course catalog details for ${course.code}.`
          : 'Define a curricular course unit with academic credits and department assignment.'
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
            form="course-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
          >
            {isEditMode ? 'Save Changes' : 'Create Course'}
          </Button>
        </>
      }
    >
      <form id="course-form" onSubmit={handleSubmit} className="space-y-4">
        {conflictError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <span className="font-bold block text-amber-800 dark:text-amber-300">Duplicate Course Code (409)</span>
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
            label="Course Code"
            placeholder="e.g. CS101"
            required
            value={formData.code}
            onChange={handleChange}
            error={fieldErrors['code']}
            helperText="e.g. CS101, IT201"
            disabled={isSubmitting}
          />

          <Input
            id="credits"
            name="credits"
            type="number"
            min={1}
            max={10}
            step={1}
            label="Credit Units"
            placeholder="3"
            required
            value={formData.credits}
            onChange={handleChange}
            error={fieldErrors['credits']}
            helperText="Between 1 and 10 units"
            disabled={isSubmitting}
          />
        </div>

        <Input
          id="title"
          name="title"
          label="Course Title"
          placeholder="e.g. Introduction to Computing"
          required
          value={formData.title}
          onChange={handleChange}
          error={fieldErrors['title']}
          disabled={isSubmitting}
        />

        <Select
          id="department"
          name="department"
          label="Academic Department"
          required
          value={formData.department}
          onChange={handleChange}
          error={fieldErrors['department']}
          helperText="Synchronized with academic departments declared in Programs"
          disabled={isSubmitting || isLoadingPrograms}
        >
          <option value="">-- Select Program Department --</option>
          {availableDepartments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </Select>

        <div>
          <label
            htmlFor="description"
            className="block text-xs font-semibold uppercase tracking-wider text-champagne-muted mb-1.5"
          >
            Course Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Overview of syllabus, prerequisites, topics, and learning competencies..."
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
              Optional syllabus summary or catalog description.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
};
