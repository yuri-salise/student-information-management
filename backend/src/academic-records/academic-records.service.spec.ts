import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AcademicRecordsService } from './academic-records.service.js';
import { NotFoundException } from '@nestjs/common';

describe('AcademicRecordsService', () => {
  let service: AcademicRecordsService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      student: {
        findUnique: vi.fn(),
      },
    };
    service = new AcademicRecordsService(mockPrisma);
  });

  it('should compute weighted GPA, credits earned, and Dean\'s List standing correctly', async () => {
    const mockStudent = {
      id: 'stud-1',
      studentNumber: '2024-00001',
      firstName: 'Maria',
      lastName: 'Santos',
      email: 'maria@sims.edu',
      yearLevel: 1,
      status: 'ACTIVE',
      program: { code: 'BSCS', name: 'Bachelor of Science in Computer Science' },
      enrollments: [
        {
          id: 'e1',
          status: 'COMPLETED',
          courseOffering: {
            section: 'CS-1A',
            course: { code: 'CS101', title: 'Intro to CS', credits: 3 },
            term: {
              id: 'term-1',
              code: '2024-2025-1S',
              name: '1st Semester 2024-2025',
              academicYear: '2024-2025',
              semester: '1st',
            },
          },
          grade: { numericGrade: 1.25, letterGrade: 'A', remarks: 'Passed' },
        },
        {
          id: 'e2',
          status: 'COMPLETED',
          courseOffering: {
            section: 'CS-1A',
            course: { code: 'MATH101', title: 'Calculus I', credits: 3 },
            term: {
              id: 'term-1',
              code: '2024-2025-1S',
              name: '1st Semester 2024-2025',
              academicYear: '2024-2025',
              semester: '1st',
            },
          },
          grade: { numericGrade: 1.5, letterGrade: 'A-', remarks: 'Passed' },
        },
      ],
    };

    mockPrisma.student.findUnique.mockResolvedValue(mockStudent);

    const record = await service.getStudentAcademicRecord('stud-1');

    expect(record.studentNumber).toBe('2024-00001');
    expect(record.terms).toHaveLength(1);

    const term1 = record.terms[0];
    expect(term1.termCreditsAttempted).toBe(6);
    expect(term1.termCreditsEarned).toBe(6);
    // Weighted GPA: (1.25 * 3 + 1.50 * 3) / 6 = 8.25 / 6 = 1.375 -> 1.38
    expect(term1.termGpa).toBe(1.38);

    expect(record.summary.totalCreditsAttempted).toBe(6);
    expect(record.summary.totalCreditsEarned).toBe(6);
    expect(record.summary.cumulativeGpa).toBe(1.38);
    expect(record.summary.academicStanding).toBe("Dean's List (First Honors)");
  });

  it('leaves an incomplete grade out of the average and the earned units', async () => {
    const term = { id: 'term-1', code: 'T1', name: 'Term 1', academicYear: 'Y', semester: '1st' };
    const course = (code: string) => ({
      status: 'COMPLETED',
      courseOffering: { section: 'A', course: { code, title: code, credits: 3 }, term },
    });
    mockPrisma.student.findUnique.mockResolvedValue({
      id: 'stud-1',
      program: { code: 'BSCS', name: 'Computer Science' },
      enrollments: [
        { ...course('CS101'), grade: { numericGrade: 2, remarks: 'Passed' } },
        { ...course('CS102'), grade: { numericGrade: 1, remarks: 'Incomplete' } },
      ],
    });

    const { summary } = await service.getStudentAcademicRecord('stud-1');
    expect(summary).toMatchObject({
      cumulativeGpa: 2,
      totalCreditsAttempted: 6,
      totalCreditsEarned: 3,
    });
  });

  it('should throw NotFoundException when student ID does not exist', async () => {
    mockPrisma.student.findUnique.mockResolvedValue(null);

    await expect(service.getStudentAcademicRecord('non-existent')).rejects.toThrow(
      NotFoundException,
    );
  });
});
