import { describe, it, expect } from 'vitest';
import { findAttention } from '../src/features/dashboard/attention';
import { describeGrade, parseGrade } from '../src/features/grades/scale';
import { NAV_ITEMS } from '../src/layouts/Sidebar';
import { gradeText, termTiming } from '../src/utils';
import type { AcademicTerm, CourseOffering } from '../src/types';

const section = (code: string, over: Partial<CourseOffering>) =>
  ({
    id: code,
    course: { code },
    instructor: { id: 'i1' },
    enrolledCount: 10,
    gradedCount: 10,
    isFull: false,
    ...over,
  }) as CourseOffering;

describe('findAttention', () => {
  it('lists the sections with the most missing grades first', () => {
    const result = findAttention([
      section('CS101', {}),
      section('CS201', { gradedCount: 8 }),
      section('CS301', { gradedCount: 3 }),
    ]);
    expect(result.missingGrades.map((s) => s.id)).toEqual(['CS301', 'CS201']);
    expect(result.missingGradeCount).toBe(9);
  });

  it('finds sections without an instructor and full sections', () => {
    const result = findAttention([
      section('GE104', { instructor: null }),
      section('CS401', { isFull: true }),
    ]);
    expect(result.unassigned.map((s) => s.id)).toEqual(['GE104']);
    expect(result.full.map((s) => s.id)).toEqual(['CS401']);
  });
});

describe('termTiming', () => {
  const term = {
    startDate: '2026-08-10T00:00:00.000Z',
    endDate: '2027-01-15T00:00:00.000Z',
  } as AcademicTerm;
  const on = (day: string) => termTiming(term, Date.parse(`${day}T09:00:00.000Z`));

  it('counts whole days, and keeps the last day inside the term', () => {
    expect(on('2026-08-09')).toBe('starts in 1 day');
    expect(on('2027-01-14')).toBe('ends in 1 day');
    expect(on('2027-01-15')).toBe('ends today');
    expect(on('2027-01-16')).toBe('ended 15 Jan 2027');
  });
});

describe('grade entry', () => {
  it('accepts 1.00 to 5.00 with up to two decimals and nothing else', () => {
    expect(parseGrade('1')).toBe(1);
    expect(parseGrade(' 2.75 ')).toBe(2.75);
    expect(parseGrade('5.00')).toBe(5);
    for (const bad of ['', '0.99', '5.01', '1.755', 'INC', '1e0', '-2']) {
      expect(parseGrade(bad), bad).toBeUndefined();
    }
  });

  it('describes a grade the way the API records it', () => {
    expect(describeGrade(1)).toEqual({ letter: 'A+', remarks: 'Passed' });
    expect(describeGrade(1.3)).toEqual({ letter: 'A-', remarks: 'Passed' });
    expect(describeGrade(3)).toEqual({ letter: 'C-', remarks: 'Passed' });
    expect(describeGrade(3.01)).toEqual({ letter: 'F', remarks: 'Failed' });
    expect(describeGrade(5)).toEqual({ letter: 'F', remarks: 'Failed' });
  });

  it('shows an incomplete as INC, never as its stored number', () => {
    expect(gradeText({ numericGrade: 3, remarks: 'Incomplete' })).toBe('INC');
    expect(gradeText({ numericGrade: 1.5, remarks: 'Passed' })).toBe('1.50');
    expect(gradeText(null)).toBeUndefined();
  });
});

describe('navigation', () => {
  it('offers academic records to everyone the API allows, which leaves out instructors', () => {
    const item = NAV_ITEMS.find((i) => i.href === '/academic-record');
    expect([...item!.allowedRoles!].sort()).toEqual(['ADMIN', 'REGISTRAR', 'STUDENT']);
  });
});
