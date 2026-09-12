import { useState, useEffect, useMemo, useRef, type FC, type FormEvent } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Search,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  GraduationCap,
  X,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useAuth } from '../../context/AuthContext';
import { useOfferings } from '../offerings/useOfferings';
import { useStudents } from '../students/useStudents';
import { useTerms } from '../terms/useTerms';
import { useCreateEnrollment } from './useEnrollments';
import type { CourseOffering } from '../../types';

export interface EnrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  preselectedStudentId?: string | null;
}

export const EnrollModal: FC<EnrollModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  preselectedStudentId,
}) => {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const effectiveStudentId = isStudent ? user?.student?.id : preselectedStudentId;

  const createEnrollmentMutation = useCreateEnrollment();
  const isSubmitting = createEnrollmentMutation.isPending;

  const { data: termsData } = useTerms();
  const [selectedTermId, setSelectedTermId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [offeringSearch, setOfferingSearch] = useState('');

  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Load students for Admin/Registrar selection
  const { data: studentsData, isLoading: isLoadingStudents } = useStudents({
    limit: 100,
    status: 'ACTIVE',
  });

  // Load offerings filtered by term
  const { data: offeringsData, isLoading: isLoadingOfferings } = useOfferings({
    limit: 100,
    termId: selectedTermId || undefined,
  });

  const prevOpenRef = useRef(false);

  // Reset & initialize state on open
  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;

    if (isTransitioningToOpen) {
      setConflictError(null);
      setGeneralError(null);
      setSelectedOfferingId('');
      setOfferingSearch('');

      // Set default student ID
      if (effectiveStudentId) {
        setSelectedStudentId(effectiveStudentId);
      } else {
        setSelectedStudentId('');
      }

      // Default to current academic term if available
      const currentTerm = termsData?.find((t) => t.isCurrent);
      if (currentTerm) {
        setSelectedTermId(currentTerm.id);
      } else if (termsData && termsData.length > 0) {
        setSelectedTermId(termsData[0].id);
      }
    }

    prevOpenRef.current = isOpen;
  }, [isOpen, effectiveStudentId, termsData]);

  // Filter offerings by search input (course code, title, section)
  const filteredOfferings = useMemo(() => {
    const list = offeringsData?.data || [];
    if (!offeringSearch.trim()) return list;
    const query = offeringSearch.toLowerCase().trim();
    return list.filter(
      (o) =>
        o.section.toLowerCase().includes(query) ||
        o.course?.code.toLowerCase().includes(query) ||
        o.course?.title.toLowerCase().includes(query),
    );
  }, [offeringsData, offeringSearch]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    setGeneralError(null);

    const studentIdToEnroll = isStudent ? user?.student?.id : selectedStudentId;

    if (!studentIdToEnroll) {
      setGeneralError('Please select a student to enroll.');
      return;
    }

    if (!selectedOfferingId) {
      setGeneralError('Please select a course offering section.');
      return;
    }

    try {
      await createEnrollmentMutation.mutateAsync({
        studentId: studentIdToEnroll,
        courseOfferingId: selectedOfferingId,
      });
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      if (err instanceof AppError) {
        if (err.statusCode === 409) {
          // Explicit 409 Conflict handling for duplicate enrollment or capacity full
          setConflictError(
            err.message ||
              'Enrollment Conflict: You are either already enrolled in this course or the section has reached maximum capacity.',
          );
        } else if (err.statusCode === 422) {
          setGeneralError(err.message || 'Validation error occurred during enrollment.');
        } else if (err.statusCode === 403) {
          setGeneralError(
            err.message || 'You are not authorized to enroll this student in this course.',
          );
        } else {
          setGeneralError(err.message || 'An unexpected error occurred.');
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
      size="xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-garnet/30 border border-flame/30 flex items-center justify-center text-flame">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="text-champagne-light">
            {isStudent ? 'Course Self-Registration' : 'Manual Course Enrollment'}
          </span>
        </div>
      }
      description={
        isStudent
          ? 'Browse open course offerings, review seat availability, and register for sections.'
          : 'Enroll a student into a designated course offering section.'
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
            form="enroll-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            disabled={!selectedOfferingId || (!isStudent && !selectedStudentId)}
          >
            {isStudent ? 'Confirm Enrollment' : 'Enroll Student'}
          </Button>
        </>
      }
    >
      <form id="enroll-form" onSubmit={handleSubmit} className="space-y-4">
        {/* 409 Conflict Alert Banner */}
        {conflictError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-md shadow-black/20"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-sm text-amber-800 dark:text-amber-300">Enrollment Conflict (409)</span>
              <span className="mt-0.5 block leading-relaxed">{conflictError}</span>
            </div>
          </div>
        )}

        {/* General Error Banner */}
        {generalError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-200 flex items-start gap-3 shadow-md shadow-black/20"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-sm text-rose-800 dark:text-rose-300">Registration Failed</span>
              <span className="mt-0.5 block leading-relaxed">{generalError}</span>
            </div>
          </div>
        )}

        {/* Student Identification Context */}
        {isStudent ? (
          <div className="p-3.5 rounded-xl bg-maroon-dark/80 border border-garnet/40 flex items-center justify-between gap-3 text-xs shadow-md shadow-black/20">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-flame shrink-0" />
              <div>
                <span className="text-champagne-muted">Enrolling Account:</span>{' '}
                <strong className="text-champagne-light">
                  {user.firstName} {user.lastName}
                </strong>{' '}
                <span className="font-mono text-champagne bg-canvas-root px-2 py-0.5 rounded border border-garnet/40 ml-1">
                  {user.student?.studentNumber || 'Student'}
                </span>
              </div>
            </div>
            <span className="text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full font-semibold border border-emerald-300 dark:border-emerald-500/40 text-[11px]">
              Active Student
            </span>
          </div>
        ) : (
          <div>
            <Select
              id="selectedStudentId"
              name="selectedStudentId"
              label="Student"
              required
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setConflictError(null);
              }}
              disabled={isSubmitting || isLoadingStudents}
              helperText="Select active student to enroll"
            >
              <option value="">-- Select Active Student --</option>
              {studentsData?.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentNumber} - {s.lastName}, {s.firstName} (Year {s.yearLevel})
                </option>
              ))}
            </Select>
          </div>
        )}

        {/* Term Selector & Offering Search Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Select
            id="termId"
            name="termId"
            label="Academic Term"
            value={selectedTermId}
            onChange={(e) => {
              setSelectedTermId(e.target.value);
              setSelectedOfferingId('');
              setConflictError(null);
            }}
            disabled={isSubmitting}
            helperText="Offerings for selected term"
          >
            <option value="">All Academic Terms</option>
            {termsData?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} - {t.name} {t.isCurrent ? '(Current)' : ''}
              </option>
            ))}
          </Select>

          <div>
            <label
              htmlFor="offering-search"
              className="block text-xs font-semibold uppercase tracking-wider text-champagne-muted mb-1.5"
            >
              Filter Sections
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted/60">
                <Search className="w-4 h-4" />
              </div>
              <input
                id="offering-search"
                type="text"
                placeholder="Filter by code, title, section..."
                value={offeringSearch}
                onChange={(e) => setOfferingSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-lg border border-garnet/40 text-xs focus:outline-none focus:border-flame focus:ring-2 focus:ring-flame/20 bg-canvas-surface text-champagne-light placeholder-champagne-muted/50"
              />
              {offeringSearch && (
                <button
                  type="button"
                  onClick={() => setOfferingSearch('')}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-champagne-muted hover:text-champagne-light"
                  aria-label="Clear filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-champagne-muted/70">
              Narrow down available course sections
            </p>
          </div>
        </div>

        {/* Offerings Picker List */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-champagne-muted mb-2">
            Available Course Sections ({filteredOfferings.length})
          </label>

          {isLoadingOfferings ? (
            <div className="py-8 text-center text-xs text-champagne-muted">
              Loading open course offerings...
            </div>
          ) : filteredOfferings.length === 0 ? (
            <div className="py-8 text-center rounded-xl border border-dashed border-garnet/40 text-xs text-champagne-muted bg-canvas-surface/50">
              No course offerings found for the selected criteria.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {filteredOfferings.map((offering: CourseOffering) => {
                const isSelected = selectedOfferingId === offering.id;
                const isFull = offering.isFull || offering.availableSeats === 0;
                const capacityPercentage = Math.min(
                  100,
                  Math.round((offering.enrolledCount / offering.capacity) * 100),
                );

                return (
                  <div
                    key={offering.id}
                    onClick={() => {
                      if (!isFull) {
                        setSelectedOfferingId(offering.id);
                        setConflictError(null);
                        setGeneralError(null);
                      }
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer select-none ${
                      isFull
                        ? 'opacity-50 bg-canvas-root/40 border-garnet/20 cursor-not-allowed'
                        : isSelected
                          ? 'bg-garnet/30 border-flame ring-2 ring-flame/30 shadow-md shadow-black/20'
                          : 'bg-canvas-surface border-garnet/30 hover:border-flame/50 hover:bg-maroon-dark/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="selectedOffering"
                          id={`offering-${offering.id}`}
                          value={offering.id}
                          checked={isSelected}
                          disabled={isFull}
                          onChange={() => {
                            setSelectedOfferingId(offering.id);
                            setConflictError(null);
                            setGeneralError(null);
                          }}
                          className="mt-1 text-flame focus:ring-flame h-4 w-4 border-garnet/50 bg-canvas-surface"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-champagne-light text-xs bg-canvas-root px-2 py-0.5 rounded border border-garnet/40">
                              {offering.course?.code} - {offering.section}
                            </span>
                            <span className="font-semibold text-champagne-light text-xs">
                              {offering.course?.title}
                            </span>
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 dark:bg-garnet/30 text-rose-900 dark:text-champagne border border-rose-300 dark:border-garnet/50">
                              {offering.course?.credits} Units
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-champagne-muted mt-1.5">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-flame/70" />
                              <span>{offering.term?.code}</span>
                            </div>

                            {offering.schedule && (
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-flame/70" />
                                <span>{offering.schedule}</span>
                              </div>
                            )}

                            {offering.room && (
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-flame/70" />
                                <span>{offering.room}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Capacity Status */}
                      <div className="shrink-0 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-xs font-bold text-champagne-light">
                            {offering.enrolledCount} / {offering.capacity}
                          </span>
                          {isFull ? (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-950/60 text-rose-300 border border-rose-500/40">
                              FULL
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-emerald-950/60 text-emerald-300 border border-emerald-500/40">
                              {offering.availableSeats} left
                            </span>
                          )}
                        </div>

                        {/* Mini progress bar */}
                        <div className="w-24 h-1.5 bg-canvas-root rounded-full overflow-hidden border border-garnet/30 mt-1.5 ml-auto">
                          <div
                            className={`h-full ${
                              isFull
                                ? 'bg-rose-500'
                                : capacityPercentage >= 85
                                  ? 'bg-amber-500'
                                  : 'bg-flame'
                            }`}
                            style={{ width: `${capacityPercentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};
