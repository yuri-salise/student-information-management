import { describe, it, expect } from 'vitest';
import type { Student, StudentQuery } from '../src/types/student';

// Helper functions mirroring StudentSearchSelect logic
export function formatStudentDisplay(student: Student): string {
  return `${student.studentNumber} — ${student.lastName}, ${student.firstName}`;
}

export function getStudentInitials(student: Pick<Student, 'firstName' | 'lastName'>): string {
  const first = student.firstName?.[0] || '';
  const last = student.lastName?.[0] || '';
  return `${first}${last}`.toUpperCase();
}

export function buildStudentSearchQuery(
  searchTerm: string,
  status: Student['status'] = 'ACTIVE',
  limit: number = 15,
): StudentQuery {
  const trimmed = searchTerm.trim();
  return {
    search: trimmed || undefined,
    status,
    limit,
  };
}

describe('Student Search & Select Logic', () => {
  const mockStudent: Student = {
    id: 'stud-uuid-1',
    studentNumber: '2024-00001',
    firstName: 'Juan',
    lastName: 'Dela Cruz',
    email: 'juan.delacruz@university.edu.ph',
    yearLevel: 3,
    status: 'ACTIVE',
    programId: 'prog-uuid-1',
    program: {
      id: 'prog-uuid-1',
      code: 'BSCS',
      name: 'Bachelor of Science in Computer Science',
    },
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  describe('formatStudentDisplay', () => {
    it('should format student display with student number and full name', () => {
      expect(formatStudentDisplay(mockStudent)).toBe('2024-00001 — Dela Cruz, Juan');
    });
  });

  describe('getStudentInitials', () => {
    it('should generate two-letter uppercase initials for avatar', () => {
      expect(getStudentInitials(mockStudent)).toBe('JD');
    });

    it('should handle single character or empty names gracefully', () => {
      expect(getStudentInitials({ firstName: 'A', lastName: 'B' })).toBe('AB');
      expect(getStudentInitials({ firstName: '', lastName: 'Santos' })).toBe('S');
    });
  });

  describe('buildStudentSearchQuery', () => {
    it('should build clean query with trimmed search string and active status', () => {
      const query = buildStudentSearchQuery('  2024-00001  ');
      expect(query).toEqual({
        search: '2024-00001',
        status: 'ACTIVE',
        limit: 15,
      });
    });

    it('should omit search field when empty or whitespace-only to return general active students', () => {
      const emptyQuery = buildStudentSearchQuery('');
      expect(emptyQuery).toEqual({
        search: undefined,
        status: 'ACTIVE',
        limit: 15,
      });

      const whitespaceQuery = buildStudentSearchQuery('    ');
      expect(whitespaceQuery.search).toBeUndefined();
    });

    it('should support custom status and custom limit for thousands of records', () => {
      const query = buildStudentSearchQuery('Cruz', 'ACTIVE', 50);
      expect(query).toEqual({
        search: 'Cruz',
        status: 'ACTIVE',
        limit: 50,
      });
    });
  });
});
