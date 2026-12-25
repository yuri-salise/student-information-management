import type { FC } from 'react';
import { Checkbox, FormDialog, Input } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { fullName } from '../../utils';
import { resolveGradeStatus } from '../../types/grade';
import { useCreateGrade, useUpdateGrade } from './useGrades';
import { GRADE_STEPS, describeGrade, parseGrade } from './scale';

export interface GradeTarget {
  enrollmentId: string;
  student: { firstName: string; lastName: string; studentNumber: string };
  className: string;
  grade?: { id: string; numericGrade: number; remarks: string | null } | null;
}

export interface GradeEntryModalProps {
  target: GradeTarget;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export const GradeEntryModal: FC<GradeEntryModalProps> = ({ target, onClose, onSaved }) => {
  const createGrade = useCreateGrade();
  const updateGrade = useUpdateGrade();
  const { grade, student } = target;

  const wasIncomplete =
    !!grade && resolveGradeStatus(grade.remarks, grade.numericGrade) === 'INCOMPLETE';
  const form = useForm({
    numericGrade: grade?.numericGrade.toFixed(2) ?? '',
    incomplete: wasIncomplete ? 'yes' : '',
  });
  const value = parseGrade(form.values.numericGrade);
  const result = value === undefined ? undefined : describeGrade(value);

  return (
    <FormDialog
      title={grade ? 'Change grade' : 'Enter grade'}
      description={`${fullName(student)}, ${student.studentNumber}, ${target.className}`}
      submitText={grade ? 'Save change' : 'Save grade'}
      isSaving={form.isSaving}
      error={form.formError}
      onClose={onClose}
      onSubmit={form.onSubmit(
        (v): Record<string, string> =>
          parseGrade(v.numericGrade) === undefined
            ? { numericGrade: 'Enter a grade from 1.00 to 5.00' }
            : {},
        async (v) => {
          const numericGrade = parseGrade(v.numericGrade)!;
          const remarks = v.incomplete ? 'Incomplete' : describeGrade(numericGrade).remarks;
          if (grade) {
            await updateGrade.mutateAsync({ id: grade.id, data: { numericGrade, remarks } });
          } else {
            await createGrade.mutateAsync({
              enrollmentId: target.enrollmentId,
              numericGrade,
              remarks,
            });
          }
          onSaved(
            `Saved ${v.incomplete ? 'an incomplete' : numericGrade.toFixed(2)} for ${fullName(student)}.`,
          );
          onClose();
        },
      )}
    >
      <Input
        label="Grade"
        required
        inputMode="decimal"
        autoComplete="off"
        helperText={
          result
            ? `Letter grade ${result.letter}, ${form.values.incomplete ? 'incomplete' : result.remarks.toLowerCase()}`
            : '1.00 is the highest, 3.00 is the lowest pass, 5.00 is a fail'
        }
        {...form.field('numericGrade')}
        className="max-w-40 text-lg! tabular-nums"
      />
      <div role="group" aria-label="Common grades" className="flex flex-wrap gap-1.5">
        {GRADE_STEPS.map((step) => (
          <button
            key={step}
            type="button"
            aria-pressed={value === step}
            onClick={() => form.setValue('numericGrade', step.toFixed(2))}
            className={`min-h-9 rounded-md border px-3 tabular-nums ${
              value === step
                ? 'border-accent bg-accent font-medium text-white'
                : 'border-line-strong hover:bg-sunken'
            }`}
          >
            {step.toFixed(2)}
          </button>
        ))}
      </div>
      <Checkbox
        label="Mark as incomplete"
        hint="The grade stays out of the student's average until you change it."
        checked={!!form.values.incomplete}
        onChange={(on) => form.setValue('incomplete', on ? 'yes' : '')}
      />
      {!grade && (
        <p className="text-muted">
          Saving completes this enrollment. The student sees the grade at once.
        </p>
      )}
    </FormDialog>
  );
};
