import { useState, useEffect, type FC, type FormEvent } from 'react';
import { Award, AlertCircle, CheckCircle2, BookOpen, User, Calendar, Sparkles } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useCreateGrade, useUpdateGrade } from './useGrades';
import { AppError } from '../../api/errors';
import type {
  Enrollment,
  Grade,
  OfferingRosterItem,
  CourseOfferingDetail,
  CourseOffering,
} from '../../types';
import { resolveGradeStatus, normalizeRemarks } from '../../types/grade';

export const STANDARD_GRADE_OPTIONS = [
  { value: 1.0, label: '1.00 — Excellent (A+)', letter: 'A+', remarks: 'Passed' },
  { value: 1.25, label: '1.25 — Very Good (A)', letter: 'A', remarks: 'Passed' },
  { value: 1.5, label: '1.50 — Very Good (A-)', letter: 'A-', remarks: 'Passed' },
  { value: 1.75, label: '1.75 — Good (B+)', letter: 'B+', remarks: 'Passed' },
  { value: 2.0, label: '2.00 — Good (B)', letter: 'B', remarks: 'Passed' },
  { value: 2.25, label: '2.25 — Good (B-)', letter: 'B-', remarks: 'Passed' },
  { value: 2.5, label: '2.50 — Fair (C+)', letter: 'C+', remarks: 'Passed' },
  { value: 2.75, label: '2.75 — Fair (C)', letter: 'C', remarks: 'Passed' },
  { value: 3.0, label: '3.00 — Passing (C-)', letter: 'C-', remarks: 'Passed' },
  { value: 5.0, label: '5.00 — Failed (F)', letter: 'F', remarks: 'Failed' },
] as const;

export function deriveGradeDetails(num: number): { letter: string; remarks: string } {
  let letter = 'F';
  if (num <= 1.0) letter = 'A+';
  else if (num <= 1.25) letter = 'A';
  else if (num <= 1.5) letter = 'A-';
  else if (num <= 1.75) letter = 'B+';
  else if (num <= 2.0) letter = 'B';
  else if (num <= 2.25) letter = 'B-';
  else if (num <= 2.5) letter = 'C+';
  else if (num <= 2.75) letter = 'C';
  else if (num <= 3.0) letter = 'C-';

  const remarks = num <= 3.0 ? 'Passed' : 'Failed';
  return { letter, remarks };
}

export type GradeEntryEnrollmentTarget =
  | Enrollment
  | (OfferingRosterItem & { courseOffering?: CourseOfferingDetail | CourseOffering });

export interface GradeEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
  enrollment?: GradeEntryEnrollmentTarget | null;
  grade?: Grade | null;
}

export const GradeEntryModal: FC<GradeEntryModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  enrollment,
  grade,
}) => {
  // Resolve effective enrollment and existing grade
  const resolvedEnrollment = grade?.enrollment || enrollment;
  const existingGradeId = grade?.id || resolvedEnrollment?.grade?.id;
  const isEditing = Boolean(existingGradeId);

  const [numericGradeStr, setNumericGradeStr] = useState<string>('1.00');
  const [letterGrade, setLetterGrade] = useState<string>('A+');
  const [remarks, setRemarks] = useState<string>('Passed');
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const createGradeMutation = useCreateGrade();
  const updateGradeMutation = useUpdateGrade();
  const isSubmitting = createGradeMutation.isPending || updateGradeMutation.isPending;

  // Initialize or reset form values when modal opens or target changes
  useEffect(() => {
    if (isOpen) {
      setServerError(null);
      setFieldErrors({});

      const initialGrade = grade || resolvedEnrollment?.grade;
      if (initialGrade) {
        const numVal = initialGrade.numericGrade;
        setNumericGradeStr(numVal.toFixed(2));
        const derived = deriveGradeDetails(numVal);
        setLetterGrade(initialGrade.letterGrade || derived.letter);
        setRemarks(normalizeRemarks(initialGrade.remarks || derived.remarks, numVal));

        const isStandard = STANDARD_GRADE_OPTIONS.some(
          (opt) => Math.abs(opt.value - numVal) < 0.001,
        );
        setIsCustomMode(!isStandard);
      } else {
        setNumericGradeStr('1.00');
        setLetterGrade('A+');
        setRemarks('Passed');
        setIsCustomMode(false);
      }
    }
  }, [isOpen, grade, resolvedEnrollment]);

  // Handle standard option selection
  const handleSelectStandardGrade = (valueStr: string) => {
    if (valueStr === 'custom') {
      setIsCustomMode(true);
      return;
    }
    const num = parseFloat(valueStr);
    if (!isNaN(num)) {
      setNumericGradeStr(num.toFixed(2));
      const derived = deriveGradeDetails(num);
      setLetterGrade(derived.letter);
      setRemarks(derived.remarks);
      setIsCustomMode(false);
    }
  };

  // Handle manual custom grade change
  const handleCustomGradeChange = (val: string) => {
    setNumericGradeStr(val);
    const num = parseFloat(val);
    if (!isNaN(num)) {
      const derived = deriveGradeDetails(num);
      setLetterGrade(derived.letter);
      setRemarks(derived.remarks);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const num = parseFloat(numericGradeStr);
    if (isNaN(num)) {
      setFieldErrors({ numericGrade: 'Please enter a valid numeric grade.' });
      return;
    }

    if (num < 1.0 || num > 100.0) {
      setFieldErrors({ numericGrade: 'Numeric grade must be between 1.00 and 100.00.' });
      return;
    }

    const payload = {
      numericGrade: num,
      letterGrade: letterGrade.trim() || undefined,
      remarks: remarks.trim() || undefined,
    };

    try {
      if (isEditing && existingGradeId) {
        await updateGradeMutation.mutateAsync({
          id: existingGradeId,
          data: payload,
        });
        onSuccess?.('Grade updated successfully.');
      } else {
        if (!resolvedEnrollment?.id) {
          setServerError('Missing enrollment reference.');
          return;
        }
        await createGradeMutation.mutateAsync({
          enrollmentId: resolvedEnrollment.id,
          ...payload,
        });
        onSuccess?.('Grade submitted and enrollment finalized successfully.');
      }
      onClose();
    } catch (err: unknown) {
      if (err instanceof AppError) {
        setServerError(err.message);
        if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
          setFieldErrors(err.fieldErrors);
        }
      } else if (err instanceof Error) {
        setServerError(err.message);
      } else {
        setServerError('An unexpected error occurred while saving the grade.');
      }
    }
  };

  const student = resolvedEnrollment?.student;
  const course = resolvedEnrollment?.courseOffering?.course;
  const offering = resolvedEnrollment?.courseOffering;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-garnet/30 border border-flame/30 flex items-center justify-center text-flame">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <span className="text-champagne-light">{isEditing ? 'Update Academic Grade' : 'Submit Academic Grade'}</span>
          </div>
        </div>
      }
      description={
        isEditing
          ? 'Modify the existing academic grade record and recalculate standing.'
          : 'Submit a final grade for this student enrollment. Submitting marks enrollment as COMPLETED.'
      }
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <Button variant="outline" size="md" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {isEditing ? 'Save Changes' : 'Submit Final Grade'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Student & Course Context Card */}
        <div className="bg-canvas-surface rounded-xl border border-garnet/30 p-4 space-y-3 shadow-md shadow-black/20">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Student Info */}
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-champagne-muted/70 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-flame" />
                Student Information
              </span>
              <div className="font-semibold text-champagne-light text-sm">
                {student ? `${student.lastName}, ${student.firstName}` : 'Unknown Student'}
              </div>
              <div className="font-mono text-champagne text-xs">
                {student?.studentNumber || 'N/A'}
              </div>
              {student?.email && <div className="text-champagne-muted text-[11px]">{student.email}</div>}
            </div>

            {/* Course Offering Info */}
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-champagne-muted/70 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-flame" />
                Course & Section
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-champagne-light bg-canvas-root px-2 py-0.5 rounded border border-garnet/40 text-xs">
                  {course?.code || 'N/A'} - {offering?.section || 'N/A'}
                </span>
                {course?.credits && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-100 dark:bg-garnet/30 text-rose-900 dark:text-champagne rounded-full border border-rose-300 dark:border-garnet/50">
                    {course.credits} Units
                  </span>
                )}
              </div>
              <div className="text-champagne font-medium truncate" title={course?.title}>
                {course?.title || 'Unknown Course'}
              </div>
              {offering?.term && (
                <div className="text-champagne-muted text-[11px] flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-flame" />
                  <span>{offering.term.code} ({offering.term.academicYear})</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Server Error Alert */}
        {serverError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-200 flex items-start gap-2.5 text-xs shadow-md shadow-black/20"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold block text-rose-800 dark:text-rose-300">Grade submission error</span>
              <span>{serverError}</span>
            </div>
          </div>
        )}

        {/* Grade Selection Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-champagne-muted mb-1.5">
              Standard Collegiate Grade Scale (1.00 - 5.00)
            </label>

            {!isCustomMode ? (
              <div className="space-y-2">
                <Select
                  value={numericGradeStr}
                  onChange={(e) => handleSelectStandardGrade(e.target.value)}
                  error={fieldErrors['numericGrade']}
                  className="font-mono text-sm"
                >
                  {STANDARD_GRADE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value.toFixed(2)}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="custom">✏️ Enter Custom Numeric Grade / Percentage...</option>
                </Select>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {STANDARD_GRADE_OPTIONS.map((opt) => {
                    const isSelected = Math.abs(parseFloat(numericGradeStr) - opt.value) < 0.001;
                    return (
                      <button
                        type="button"
                        key={opt.value}
                        onClick={() => handleSelectStandardGrade(opt.value.toFixed(2))}
                        className={`px-2.5 py-1 text-xs font-mono font-medium rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-garnet text-white border-flame shadow-md shadow-black/20'
                            : 'bg-canvas-surface text-champagne border-garnet/30 hover:bg-maroon-dark/50 hover:border-garnet/60'
                        }`}
                      >
                        {opt.value.toFixed(2)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <Input
                      type="number"
                      step="0.01"
                      min="1.00"
                      max="100.00"
                      value={numericGradeStr}
                      onChange={(e) => handleCustomGradeChange(e.target.value)}
                      placeholder="e.g. 1.75 or 88.5"
                      error={fieldErrors['numericGrade']}
                      className="font-mono text-sm"
                      autoFocus
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="md"
                    type="button"
                    onClick={() => {
                      setIsCustomMode(false);
                      setNumericGradeStr('1.00');
                      const derived = deriveGradeDetails(1.0);
                      setLetterGrade(derived.letter);
                      setRemarks(derived.remarks);
                    }}
                  >
                    Standard Scale
                  </Button>
                </div>
                <p className="text-[11px] text-champagne-muted">
                  Philippine collegiate scale: 1.00 (highest) to 3.00 (passing), 5.00 (failed), or percentage 50–100.
                </p>
              </div>
            )}
          </div>

          {/* Live Philippine Grade Interpretation Banner */}
          {(() => {
            const parsedNum = parseFloat(numericGradeStr);
            if (isNaN(parsedNum)) return null;
            let interp = { text: 'Failing Mark (Academic Credit Not Earned)', color: 'text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40' };
            if (parsedNum <= 1.25) interp = { text: 'Excellent Performance (Highest Academic Distinction)', color: 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40' };
            else if (parsedNum <= 1.75) interp = { text: 'Very Good Performance (Dean\'s List Quality)', color: 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/30' };
            else if (parsedNum <= 2.25) interp = { text: 'Good Performance (Above Standard)', color: 'text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-500/30' };
            else if (parsedNum <= 2.75) interp = { text: 'Fair Performance (Average)', color: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/30' };
            else if (parsedNum <= 3.00) interp = { text: 'Passing Mark (Satisfactory Completion)', color: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-500/40' };

            return (
              <div className={`p-2.5 rounded-lg border text-xs font-medium flex items-center justify-between transition-all duration-300 ${interp.color}`}>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{interp.text}</span>
                </div>
                <span className="font-mono font-bold text-xs">Scale: {parsedNum.toFixed(2)}</span>
              </div>
            );
          })()}

          {/* Derived Evaluation Preview */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-maroon-dark/80 rounded-xl border border-garnet/40 shadow-md shadow-black/20">
            <div>
              <span className="block text-[11px] font-semibold text-champagne-muted mb-1">
                Letter Grade Equivalent
              </span>
              <div className="flex items-center gap-2">
                <Input
                  value={letterGrade}
                  onChange={(e) => setLetterGrade(e.target.value)}
                  placeholder="e.g. A, B+"
                  className="font-bold text-champagne-light uppercase font-mono text-xs py-1"
                  error={fieldErrors['letterGrade']}
                />
                <span className="text-[11px] text-flame font-medium inline-flex items-center gap-1 shrink-0">
                  <Sparkles className="w-3 h-3" /> Auto
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-semibold text-champagne-muted mb-1">
                Academic Remarks
              </span>
              <div className="flex items-center gap-2">
                <Select
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="text-xs py-1 font-semibold"
                  error={fieldErrors['remarks']}
                >
                  <option value="Passed">Passed</option>
                  <option value="Failed">Failed</option>
                  <option value="Incomplete">Incomplete</option>
                </Select>
                <div className="shrink-0">
                  <StatusBadge
                    status={resolveGradeStatus(remarks, parseFloat(numericGradeStr))}
                    size="sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Submission Notice */}
          <div className="rounded-lg bg-canvas-surface border border-garnet/30 p-3 text-xs text-champagne-muted leading-relaxed">
            <p className="flex items-center gap-1.5 font-semibold text-champagne-light mb-0.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-flame" />
              Enrollment Finalization
            </p>
            Upon submission, this enrollment will be permanently recorded with status{' '}
            <strong className="text-champagne-light font-semibold">COMPLETED</strong> and included in the student's official GPA and academic transcript calculation.
          </div>
        </div>
      </form>
    </Modal>
  );
};
