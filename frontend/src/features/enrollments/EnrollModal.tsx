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
          <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <BookOpen className="w-4 h-4" />
          </div>
          <span>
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
            className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 shadow-xs"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-sm">Enrollment Conflict (409)</span>
              <span className="mt-0.5 block leading-relaxed">{conflictError}</span>
            </div>
          </div>
        )}

        {/* General Error Banner */}
        {generalError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3 shadow-xs"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-sm">Registration Failed</span>
              <span className="mt-0.5 block leading-relaxed">{generalError}</span>
            </div>
          </div>
        )}

        {/* Student Identification Context */}
        {isStudent ? (
          <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <span className="text-slate-500">Enrolling Account:</span>{' '}
                <strong className="text-slate-900">
                  {user.firstName} {user.lastName}
                </strong>{' '}
                <span className="font-mono text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200 ml-1">
                  {user.student?.studentNumber || 'Student'}
                </span>
              </div>
            </div>
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold border border-emerald-200 text-[11px]">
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
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Filter Sections
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                id="offering-search"
                type="text"
                placeholder="Filter by code, title, section..."
                value={offeringSearch}
                onChange={(e) => setOfferingSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 bg-white placeholder-slate-400"
              />
              {offeringSearch && (
                <button
                  type="button"
                  onClick={() => setOfferingSearch('')}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
                  aria-label="Clear filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Narrow down available course sections
            </p>
          </div>
        </div>

        {/* Offerings Picker List */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
            Available Course Sections ({filteredOfferings.length})
          </label>

          {isLoadingOfferings ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Loading open course offerings...
            </div>
          ) : filteredOfferings.length === 0 ? (
            <div className="py-8 text-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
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
                        ? 'opacity-60 bg-slate-50 border-slate-200 cursor-not-allowed'
                        : isSelected
                          ? 'bg-indigo-50/80 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/50'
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
                          className="mt-1 text-indigo-600 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {offering.course?.code} - {offering.section}
                            </span>
                            <span className="font-semibold text-slate-900 text-xs">
                              {offering.course?.title}
                            </span>
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                              {offering.course?.credits} Units
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1.5">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{offering.term?.code}</span>
                            </div>

                            {offering.schedule && (
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                <span>{offering.schedule}</span>
                              </div>
                            )}

                            {offering.room && (
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                <span>{offering.room}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Capacity Status */}
                      <div className="shrink-0 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            {offering.enrolledCount} / {offering.capacity}
                          </span>
                          {isFull ? (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-100 text-rose-700 border border-rose-200">
                              FULL
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {offering.availableSeats} left
                            </span>
                          )}
                        </div>

                        {/* Mini progress bar */}
                        <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60 mt-1.5 ml-auto">
                          <div
                            className={`h-full ${
                              isFull
                                ? 'bg-rose-500'
                                : capacityPercentage >= 85
                                  ? 'bg-amber-500'
                                  : 'bg-indigo-600'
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
