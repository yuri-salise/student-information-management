/** The collegiate scale: 1.00 is the highest mark, 3.00 the lowest pass, 5.00 a fail. */
export const GRADE_STEPS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 5];

const LETTERS = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-'];

/** Reads what someone typed. Undefined when the API would refuse it. */
export function parseGrade(text: string): number | undefined {
  const value = Number(text.trim());
  return text.trim() && value >= 1 && value <= 5 && /^\d(\.\d{1,2})?$/.test(text.trim())
    ? value
    : undefined;
}

/** What the API will record for this number. */
export function describeGrade(value: number) {
  const step = GRADE_STEPS.findIndex((s) => value <= s);
  return { letter: LETTERS[step] ?? 'F', remarks: value <= 3 ? 'Passed' : 'Failed' };
}
