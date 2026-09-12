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
  Users,
  Check,
  CheckSquare,
  Square,
  Layers,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useAuth } from '../../context/AuthContext';
import { useOfferings } from '../offerings/useOfferings';
import { StudentSearchSelect } from '../students/StudentSearchSelect';
import { useStudents } from '../students/useStudents';
import { useTerms } from '../terms/useTerms';
import { useCreateEnrollment, useBulkEnrollment } from './useEnrollments';
import type { CourseOffering } from '../../types';

export interface EnrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  preselectedStudentId?: string | null;
  preselectedOfferingId?: string | null;
}

export const EnrollModal: FC<EnrollModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  preselectedStudentId,
  preselectedOfferingId,
}) => {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const isStaff = user?.role === 'ADMIN' || user?.role === 'REGISTRAR';
  const effectiveStudentId = isStudent ? user?.student?.id : preselectedStudentId;

  const createEnrollmentMutation = useCreateEnrollment();
  const bulkEnrollmentMutation = useBulkEnrollment();
  const isSubmitting = createEnrollmentMutation.isPending || bulkEnrollmentMutation.isPending;

  // Enroller Mode Toggle: 'by-student' (Enroll 1 student into multiple courses) or 'by-section' (Enroll multiple students into 1 course section)
  const [enrollMode, setEnrollMode] = useState<'by-student' | 'by-section'>('by-student');

  const { data: termsData } = useTerms();
  const [selectedTermId, setSelectedTermId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedOfferingIds, setSelectedOfferingIds] = useState<string[]>([]);
  const [offeringSearch, setOfferingSearch] = useState('');

  // Multi-student state for 'by-section' mode
  const [selectedSectionOfferingId, setSelectedSectionOfferingId] = useState('');
  const [sectionStudentSearch, setSectionStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  const [conflictError, setConflictError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Load offerings filtered by term
  const { data: offeringsData, isLoading: isLoadingOfferings } = useOfferings({
    limit: 100,
    termId: selectedTermId || undefined,
  });

  // Load students for section batch mode
  const { data: batchStudentsResult, isLoading: isLoadingBatchStudents } = useStudents({
    search: sectionStudentSearch.trim() || undefined,
    status: 'ACTIVE',
    limit: 30,
  });

  const prevOpenRef = useRef(false);

  // Reset & initialize state on open
  useEffect(() => {
    const isTransitioningToOpen = isOpen && !prevOpenRef.current;

    if (isTransitioningToOpen) {
      setConflictError(null);
      setGeneralError(null);
      setSelectedOfferingIds([]);
      setOfferingSearch('');
      setSelectedStudentIds([]);
      setSectionStudentSearch('');

      if (preselectedOfferingId) {
        setEnrollMode('by-section');
        setSelectedSectionOfferingId(preselectedOfferingId);
      } else {
        setEnrollMode('by-student');
        setSelectedSectionOfferingId('');
      }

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
  }, [isOpen, effectiveStudentId, preselectedOfferingId, termsData]);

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

  // Calculate total units of selected courses
  const selectedUnitsSummary = useMemo(() => {
    const list = offeringsData?.data || [];
    const selected = list.filter((o) => selectedOfferingIds.includes(o.id));
    const totalCredits = selected.reduce((sum, o) => sum + (o.course?.credits ?? 0), 0);
    return { count: selected.length, totalCredits };
  }, [offeringsData, selectedOfferingIds]);

  const toggleOfferingSelection = (offeringId: string, isFull: boolean) => {
    if (isFull) return;
    setConflictError(null);
    setGeneralError(null);
    setSelectedOfferingIds((prev) =>
      prev.includes(offeringId) ? prev.filter((id) => id !== offeringId) : [...prev, offeringId],
    );
  };

  const toggleStudentSelection = (studId: string) => {
    setConflictError(null);
    setGeneralError(null);
    setSelectedStudentIds((prev) =>
      prev.includes(studId) ? prev.filter((id) => id !== studId) : [...prev, studId],
    );
  };

  const handleSelectAllFilteredOfferings = () => {
    const available = filteredOfferings
      .filter((o) => !o.isFull && o.availableSeats > 0)
      .map((o) => o.id);
    setSelectedOfferingIds((prev) => Array.from(new Set([...prev, ...available])));
  };

  const handleClearOfferingSelection = () => {
    setSelectedOfferingIds([]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    setGeneralError(null);

    // MODE 1: By Student (Multi-Course)
    if (enrollMode === 'by-student') {
      const studentIdToEnroll = isStudent ? user?.student?.id : selectedStudentId;

      if (!studentIdToEnroll) {
        setGeneralError('Please select a student to enroll.');
        return;
      }

      if (selectedOfferingIds.length === 0) {
        setGeneralError('Please select at least one course offering section.');
        return;
      }

      try {
        if (selectedOfferingIds.length === 1) {
          // Single course enrollment
          await createEnrollmentMutation.mutateAsync({
            studentId: studentIdToEnroll,
            courseOfferingId: selectedOfferingIds[0],
          });
        } else {
          // Bulk multi-course enrollment
          const result = await bulkEnrollmentMutation.mutateAsync({
            studentId: studentIdToEnroll,
            courseOfferingIds: selectedOfferingIds,
          });

          if (result.errors && result.errors.length > 0 && result.enrolledCount === 0) {
            setConflictError(result.errors.join(' • '));
            return;
          }
        }

        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        if (err instanceof AppError) {
          if (err.statusCode === 409) {
            setConflictError(
              err.message ||
                'Enrollment Conflict: Student is either already enrolled in this course or the section has reached capacity.',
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
      return;
    }

    // MODE 2: By Section (Multi-Student)
    if (enrollMode === 'by-section') {
      if (!selectedSectionOfferingId) {
        setGeneralError('Please select a target course offering section.');
        return;
      }

      if (selectedStudentIds.length === 0) {
        setGeneralError('Please select at least one student to enroll.');
        return;
      }

      try {
        const result = await bulkEnrollmentMutation.mutateAsync({
          courseOfferingId: selectedSectionOfferingId,
          studentIds: selectedStudentIds,
        });

        if (result.errors && result.errors.length > 0 && result.enrolledCount === 0) {
          setConflictError(result.errors.join(' • '));
          return;
        }

        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        if (err instanceof AppError) {
          setGeneralError(err.message || 'Failed to bulk enroll students into section.');
        } else if (err instanceof Error) {
          setGeneralError(err.message);
        } else {
          setGeneralError('An unexpected server error occurred.');
        }
      }
    }
  };

  const isFormValid =
    enrollMode === 'by-student'
      ? selectedOfferingIds.length > 0 && (isStudent || Boolean(selectedStudentId))
      : Boolean(selectedSectionOfferingId) && selectedStudentIds.length > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-garnet/30 border border-flame/30 flex items-center justify-center text-white">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="text-champagne-light">
            {isStudent ? 'Course Self-Registration' : 'Course Enrollment & Bulk Operations'}
          </span>
        </div>
      }
      description={
        isStudent
          ? 'Browse open course offerings, review seat availability, and register for one or multiple subjects.'
          : 'Enroll students individually or batch-register students and sections into designated courses.'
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
            disabled={!isFormValid}
          >
            {enrollMode === 'by-student'
              ? selectedOfferingIds.length > 1
                ? `Enroll in ${selectedOfferingIds.length} Courses (${selectedUnitsSummary.totalCredits} Units)`
                : isStudent
                  ? 'Confirm Enrollment'
                  : 'Enroll Student'
              : `Enroll ${selectedStudentIds.length} Students into Section`}
          </Button>
        </>
      }
    >
      <form id="enroll-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Enroller Mode Selector (Admin & Registrar Only) */}
        {isStaff && (
          <div className="flex items-center gap-2 p-1 bg-maroon-dark/60 rounded-xl border border-garnet/30">
            <button
              type="button"
              onClick={() => {
                setEnrollMode('by-student');
                setConflictError(null);
                setGeneralError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                enrollMode === 'by-student'
                  ? 'bg-garnet text-white shadow-md shadow-black/20'
                  : 'text-champagne-muted hover:text-champagne-light'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>By Student (Multi-Course)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEnrollMode('by-section');
                setConflictError(null);
                setGeneralError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                enrollMode === 'by-section'
                  ? 'bg-garnet text-white shadow-md shadow-black/20'
                  : 'text-champagne-muted hover:text-champagne-light'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>By Section (Multi-Student Roster)</span>
            </button>
          </div>
        )}

        {/* 409 Conflict Alert Banner */}
        {conflictError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-md shadow-black/20"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold block text-sm text-amber-800 dark:text-amber-300">
                Enrollment Notice / Conflict
              </span>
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
              <span className="font-bold block text-sm text-rose-800 dark:text-rose-300">Action Required</span>
              <span className="mt-0.5 block leading-relaxed">{generalError}</span>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODE 1: BY STUDENT (Multi-Course Registration)                           */}
        {/* ========================================================================= */}
        {enrollMode === 'by-student' && (
          <>
            {/* Student Identification Context */}
            {isStudent ? (
              <div className="p-3.5 rounded-xl bg-maroon-dark/80 border border-garnet/40 flex items-center justify-between gap-3 text-xs shadow-md shadow-black/20">
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 text-flame shrink-0" />
                  <div>
                    <span className="text-champagne-muted">Enrolling Self:</span>{' '}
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
                <StudentSearchSelect
                  id="selectedStudentId"
                  label="Student to Enroll"
                  required
                  value={selectedStudentId}
                  onChange={(id) => {
                    setSelectedStudentId(id);
                    setConflictError(null);
                    setGeneralError(null);
                  }}
                  disabled={isSubmitting}
                  helperText="Search active students by student number, name, or email"
                />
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
                  setSelectedOfferingIds([]);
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
                <label className="block text-xs font-semibold text-champagne uppercase tracking-wider mb-1">
                  Filter Courses
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
                    <Search className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={offeringSearch}
                    onChange={(e) => setOfferingSearch(e.target.value)}
                    placeholder="Search by code, title, section..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-canvas-root border border-garnet/30 text-xs sm:text-sm text-champagne-light placeholder:text-champagne-muted/70 focus:border-flame focus:ring-1 focus:ring-flame outline-none"
                  />
                </div>
                <p className="text-[11px] text-champagne-muted mt-1">
                  Filter by course code (e.g. CS101) or section
                </p>
              </div>
            </div>

            {/* Course Offerings Selection List with Multi-Select Checkboxes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-champagne uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-flame" />
                  <span>Select Course Offerings ({filteredOfferings.length} available)</span>
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold text-flame normal-case">
                    {selectedUnitsSummary.count} selected • {selectedUnitsSummary.totalCredits} Units
                  </span>
                  {filteredOfferings.length > 0 && (
                    <button
                      type="button"
                      onClick={
                        selectedOfferingIds.length > 0
                          ? handleClearOfferingSelection
                          : handleSelectAllFilteredOfferings
                      }
                      className="text-[11px] text-champagne hover:text-white transition-colors underline cursor-pointer"
                    >
                      {selectedOfferingIds.length > 0 ? 'Clear All' : 'Select Available'}
                    </button>
                  )}
                </div>
              </div>

              {isLoadingOfferings ? (
                <div className="p-8 text-center text-xs text-champagne-muted bg-canvas-root/40 rounded-xl border border-garnet/20">
                  <div className="w-6 h-6 border-2 border-flame border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Loading available course offerings...
                </div>
              ) : filteredOfferings.length === 0 ? (
                <div className="p-8 text-center text-xs text-champagne-muted bg-canvas-root/40 rounded-xl border border-garnet/20">
                  {offeringSearch
                    ? `No course offerings found matching "${offeringSearch}".`
                    : 'No course offerings available for the selected term.'}
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {filteredOfferings.map((offering: CourseOffering) => {
                    const isSelected = selectedOfferingIds.includes(offering.id);
                    const isFull = offering.isFull || offering.availableSeats === 0;

                    return (
                      <div
                        key={offering.id}
                        onClick={() => toggleOfferingSelection(offering.id, isFull)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer select-none ${
                          isFull
                            ? 'opacity-50 bg-canvas-root/40 border-garnet/20 cursor-not-allowed'
                            : isSelected
                              ? 'bg-garnet/20 border-flame ring-1 ring-flame/40 shadow-sm'
                              : 'bg-canvas-surface border-garnet/30 hover:border-flame/50 hover:bg-maroon-dark/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 text-flame">
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-flame" />
                              ) : (
                                <Square className="w-4 h-4 text-champagne-muted" />
                              )}
                            </div>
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
                                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40">
                                  FULL
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                                  {offering.availableSeats} left
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ========================================================================= */}
        {/* MODE 2: BY SECTION (Multi-Student Section Roster)                         */}
        {/* ========================================================================= */}
        {enrollMode === 'by-section' && (
          <div className="space-y-4">
            {/* 1. Target Course Offering Selector */}
            <div>
              <Select
                id="selectedSectionOfferingId"
                label="Target Course Offering / Section"
                required
                value={selectedSectionOfferingId}
                onChange={(e) => {
                  setSelectedSectionOfferingId(e.target.value);
                  setConflictError(null);
                }}
                disabled={isSubmitting}
                helperText="Select the section you want to populate"
              >
                <option value="">-- Select Target Course Section --</option>
                {offeringsData?.data?.map((o) => (
                  <option key={o.id} value={o.id} disabled={o.isFull}>
                    {o.course?.code} - {o.section} ({o.course?.title}) • {o.availableSeats} seats left
                  </option>
                ))}
              </Select>
            </div>

            {/* 2. Students Search & Multi-Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-champagne uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-flame" />
                  <span>Select Students to Enroll</span>
                </span>
                <span className="text-[11px] font-bold text-flame normal-case">
                  {selectedStudentIds.length} students selected
                </span>
              </div>

              {/* Student Filter Input */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={sectionStudentSearch}
                  onChange={(e) => setSectionStudentSearch(e.target.value)}
                  placeholder="Search students by ID, name, or email..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-canvas-root border border-garnet/30 text-xs sm:text-sm text-champagne-light placeholder:text-champagne-muted/70 focus:border-flame focus:ring-1 focus:ring-flame outline-none"
                />
              </div>

              {/* Student Checklist */}
              {isLoadingBatchStudents ? (
                <div className="p-8 text-center text-xs text-champagne-muted bg-canvas-root/40 rounded-xl border border-garnet/20">
                  <div className="w-6 h-6 border-2 border-flame border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Loading students...
                </div>
              ) : (batchStudentsResult?.data || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-champagne-muted bg-canvas-root/40 rounded-xl border border-garnet/20">
                  No active students found matching search.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {(batchStudentsResult?.data || []).map((s) => {
                    const isChecked = selectedStudentIds.includes(s.id);
                    return (
                      <div
                        key={s.id}
                        onClick={() => toggleStudentSelection(s.id)}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-xs ${
                          isChecked
                            ? 'bg-garnet/20 border-flame text-white'
                            : 'bg-canvas-surface border-garnet/30 hover:bg-maroon-dark/40 text-champagne-light'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="text-flame shrink-0">
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-flame" />
                            ) : (
                              <Square className="w-4 h-4 text-champagne-muted" />
                            )}
                          </div>
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-garnet to-flame flex items-center justify-center text-white font-bold text-[10px] shrink-0">
                            {s.firstName[0]}
                            {s.lastName[0]}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold truncate">
                                {s.lastName}, {s.firstName}
                              </span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-garnet/30 text-rose-900 dark:text-champagne border border-garnet/30 font-bold">
                                {s.studentNumber}
                              </span>
                            </div>
                            <div className="text-[11px] text-champagne-muted truncate">
                              {s.program?.code ? `${s.program.code} • ` : ''}Year {s.yearLevel} •{' '}
                              {s.email}
                            </div>
                          </div>
                        </div>

                        {isChecked && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};
