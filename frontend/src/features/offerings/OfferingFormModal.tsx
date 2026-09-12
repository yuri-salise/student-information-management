import { useState, useEffect, useRef, useMemo, type FC, type FormEvent, type ChangeEvent } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useTerms } from '../terms/useTerms';
import { useCreateOffering, useUpdateOffering, useOfferings } from './useOfferings';
import { useInstructors } from '../users/useUsers';
import { CourseSearchSelect } from '../courses/CourseSearchSelect';
import { SectionCombobox } from './components/SectionCombobox';
import { RoomFacilityPicker } from './components/RoomFacilityPicker';
import { ScheduleBuilder } from './components/ScheduleBuilder';
import type { CourseOffering, Course } from '../../types';

export interface OfferingFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  offering?: CourseOffering | null;
  onSuccess?: (offering: CourseOffering) => void;
}

interface FormDataState {
  courseId: string;
  termId: string;
  section: string;
  instructorId: string;
  capacity: number;
  schedule: string;
  room: string;
}

const initialFormData: FormDataState = {
  courseId: '',
  termId: '',
  section: '',
  instructorId: '',
  capacity: 40,
  schedule: '',
  room: '',
};

export const OfferingFormModal: FC<OfferingFormModalProps> = ({
  isOpen,
  onClose,
  offering,
  onSuccess,
}) => {
  const isEditMode = !!offering;
  const createMutation = useCreateOffering();
  const updateMutation = useUpdateOffering();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const { data: termsData, isLoading: isLoadingTerms } = useTerms();
  const { data: offeringsData } = useOfferings({ limit: 100 });
  const { data: activeInstructors = [] } = useInstructors();

  const [formData, setFormData] = useState<FormDataState>(initialFormData);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Fetch offerings for the currently selected academic term to prevent duplicate offerings
  const { data: termOfferingsData } = useOfferings({
    termId: formData.termId || undefined,
    limit: 200,
  });

  const offeredCourseIds = useMemo(() => {
    const set = new Set<string>();
    termOfferingsData?.data?.forEach((item) => {
      if (isEditMode && offering && item.id === offering.id) {
        return;
      }
      if (item.courseId) {
        set.add(item.courseId);
      }
    });
    return set;
  }, [termOfferingsData, isEditMode, offering]);

  const prevOpenRef = useRef(false);
  const prevOfferingIdRef = useRef<string | undefined>(undefined);

  // Extract distinct active sections from catalog
  const existingSections = useMemo(() => {
    const set = new Set<string>();
    offeringsData?.data?.forEach((item) => {
      if (item.section && item.section.trim()) {
        set.add(item.section.trim());
      }
    });
    return Array.from(set).sort();
  }, [offeringsData]);

  // Extract distinct active rooms from catalog
  const existingRooms = useMemo(() => {
    const set = new Set<string>();
    offeringsData?.data?.forEach((item) => {
      if (item.room && item.room.trim()) {
        set.add(item.room.trim());
      }
    });
    return Array.from(set).sort();
  }, [offeringsData]);

  // Collect active instructors from API, plus historical instructors from offerings
  const instructors = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();

    // 1. All active instructors provisioned in the system
    activeInstructors.forEach((item) => {
      map.set(item.id, {
        id: item.id,
        name: item.name,
      });
    });

    // 2. Preserved current offering instructor if editing
    if (offering?.instructor) {
      map.set(offering.instructor.id, {
        id: offering.instructor.id,
        name: `${offering.instructor.firstName} ${offering.instructor.lastName}`.trim(),
      });
    }

    // 3. Fallback from offerings catalog
    offeringsData?.data?.forEach((item) => {
      if (item.instructor && !map.has(item.instructor.id)) {
        map.set(item.instructor.id, {
          id: item.instructor.id,
          name: `${item.instructor.firstName} ${item.instructor.lastName}`.trim(),
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [activeInstructors, offeringsData, offering]);

  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;
    const isOfferingChanging = isOpen && offering?.id !== prevOfferingIdRef.current;

    if (isTransitioningToOpen || isOfferingChanging) {
      if (offering) {
        setFormData({
          courseId: offering.courseId || '',
          termId: offering.termId || '',
          section: offering.section || '',
          instructorId: offering.instructorId || '',
          capacity: offering.capacity ?? 40,
          schedule: offering.schedule || '',
          room: offering.room || '',
        });
        setSelectedCourse(offering.course || null);
      } else {
        // Auto-select current term if available
        const currentTerm = termsData?.find((t) => t.isCurrent);
        setFormData({
          ...initialFormData,
          termId: currentTerm ? currentTerm.id : '',
        });
        setSelectedCourse(null);
      }
      setFieldErrors({});
      setConflictError(null);
      setGeneralError(null);
    }

    prevOpenRef.current = isOpen;
    prevOfferingIdRef.current = offering?.id;
  }, [isOpen, offering, termsData]);

  const handleCourseChange = (courseId: string, course: Course | null) => {
    setSelectedCourse(course);
    setFormData((prev) => ({
      ...prev,
      courseId,
    }));
    if (fieldErrors['courseId']) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated['courseId'];
        return updated;
      });
    }
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'capacity' ? (value === '' ? '' : Number(value)) : value,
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
    if (!formData.courseId) {
      errors.courseId = 'Please select a course';
    } else if (!isEditMode && offeredCourseIds.has(formData.courseId)) {
      errors.courseId = 'This course is already offered in the selected academic term.';
    }
    if (!formData.termId) {
      errors.termId = 'Please select an academic term';
    }
    if (!formData.section.trim()) {
      errors.section = 'Section identifier is required (e.g. CS-1A)';
    }
    if (
      formData.capacity === undefined ||
      formData.capacity === null ||
      isNaN(Number(formData.capacity))
    ) {
      errors.capacity = 'Capacity is required';
    } else if (Number(formData.capacity) < 1 || Number(formData.capacity) > 200) {
      errors.capacity = 'Capacity must be between 1 and 200';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      courseId: formData.courseId,
      termId: formData.termId,
      section: formData.section.trim().toUpperCase(),
      instructorId: formData.instructorId ? formData.instructorId : undefined,
      capacity: Number(formData.capacity),
      schedule: formData.schedule.trim() || undefined,
      room: formData.room.trim() || undefined,
    };

    try {
      if (isEditMode && offering) {
        const updated = await updateMutation.mutateAsync({
          id: offering.id,
          data: payload,
        });
        onSuccess?.(updated);
        onClose();
      } else {
        const created = await createMutation.mutateAsync(payload);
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
            setGeneralError(err.message || 'Validation failed. Please check form fields.');
          }
        } else if (err.statusCode === 409) {
          setConflictError(
            err.message ||
              'A course offering with this Course, Academic Term, and Section already exists.',
          );
        } else {
          setGeneralError(err.message || 'Failed to save course offering.');
        }
      } else if (err instanceof Error) {
        setGeneralError(err.message);
      } else {
        setGeneralError('An unexpected server error occurred.');
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={isEditMode ? 'Edit Course Offering' : 'Create New Course Offering'}
      description={
        isEditMode
          ? `Modify scheduled section and room details for ${offering.course?.code} - ${offering.section}.`
          : 'Define a scheduled course section with assigned instructor, schedule, room, and seat capacity.'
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
            form="offering-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
          >
            {isEditMode ? 'Save Changes' : 'Create Offering'}
          </Button>
        </>
      }
    >
      <form id="offering-form" onSubmit={handleSubmit} className="space-y-4">
        {conflictError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <span className="font-bold block text-amber-300">Duplicate Section Conflict (409)</span>
              <span>{conflictError}</span>
            </div>
          </div>
        )}

        {generalError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <span className="font-bold block text-rose-300">Action Failed</span>
              <span>{generalError}</span>
            </div>
          </div>
        )}

        {/* 1. Curricular Course Search Combobox */}
        <CourseSearchSelect
          id="courseId"
          label="Curricular Course Subject"
          required
          value={formData.courseId}
          onChange={handleCourseChange}
          error={fieldErrors['courseId']}
          disabled={isSubmitting}
          disabledCourseIds={offeredCourseIds}
          disabledReason="Already Offered in this Term"
          helperText="Type to search course code or title across the entire catalog"
        />

        {/* 2. Academic Term & Assigned Instructor */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            id="termId"
            name="termId"
            label="Academic Term"
            required
            value={formData.termId}
            onChange={handleChange}
            error={fieldErrors['termId']}
            disabled={isSubmitting || isLoadingTerms}
            helperText="Scheduled academic term"
          >
            <option value="">-- Select Term --</option>
            {termsData?.map((term) => (
              <option key={term.id} value={term.id}>
                {term.code} - {term.name} {term.isCurrent ? '(Current)' : ''}
              </option>
            ))}
          </Select>

          <Select
            id="instructorId"
            name="instructorId"
            label="Assigned Instructor (Optional)"
            value={formData.instructorId}
            onChange={handleChange}
            error={fieldErrors['instructorId']}
            disabled={isSubmitting}
            helperText="Faculty assigned to teach this section"
          >
            <option value="">-- Unassigned (No Instructor) --</option>
            {instructors.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.name}
              </option>
            ))}
          </Select>
        </div>

        {/* 3. Section Identifier & Student Capacity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <SectionCombobox
            id="section"
            value={formData.section}
            onChange={(section) => {
              setFormData((prev) => ({ ...prev, section }));
              if (fieldErrors['section']) {
                setFieldErrors((prev) => {
                  const updated = { ...prev };
                  delete updated['section'];
                  return updated;
                });
              }
            }}
            courseCode={selectedCourse?.code || offering?.course?.code}
            existingSections={existingSections}
            error={fieldErrors['section']}
            required
            disabled={isSubmitting}
            helperText="Cohort section identifier"
          />

          <Input
            id="capacity"
            name="capacity"
            type="number"
            min={1}
            max={200}
            step={1}
            label="Max Student Capacity"
            placeholder="40"
            required
            value={formData.capacity}
            onChange={handleChange}
            error={fieldErrors['capacity']}
            helperText="Seat limit (1 to 200 students)"
            disabled={isSubmitting}
          />
        </div>

        {/* 4. Classroom / Laboratory Facility Picker */}
        <RoomFacilityPicker
          id="room"
          value={formData.room}
          onChange={(room) => {
            setFormData((prev) => ({ ...prev, room }));
            if (fieldErrors['room']) {
              setFieldErrors((prev) => {
                const updated = { ...prev };
                delete updated['room'];
                return updated;
              });
            }
          }}
          existingRooms={existingRooms}
          error={fieldErrors['room']}
          disabled={isSubmitting}
        />

        {/* 5. Class Meeting Schedule Builder */}
        <ScheduleBuilder
          id="schedule"
          value={formData.schedule}
          onChange={(schedule) => {
            setFormData((prev) => ({ ...prev, schedule }));
            if (fieldErrors['schedule']) {
              setFieldErrors((prev) => {
                const updated = { ...prev };
                delete updated['schedule'];
                return updated;
              });
            }
          }}
          error={fieldErrors['schedule']}
          disabled={isSubmitting}
        />
      </form>
    </Modal>
  );
};
