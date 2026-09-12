import { describe, it, expect } from 'vitest';
import type { Enrollment, UserRole } from '../src/types';

// Helper functions mirroring the logic in EnrollmentsPage & EnrollModal
export function canUserEnroll(role?: UserRole): boolean {
  return role === 'ADMIN' || role === 'REGISTRAR' || role === 'STUDENT';
}

export function canUserDropEnrollment(
  userRole?: UserRole,
  userStudentId?: string | null,
  enrollment?: { status: string; studentId: string } | null,
): boolean {
  if (!enrollment || enrollment.status !== 'ENROLLED') return false;
  if (userRole === 'ADMIN' || userRole === 'REGISTRAR') return true;
  if (userRole === 'STUDENT') {
    return Boolean(userStudentId && enrollment.studentId === userStudentId);
  }
  return false;
}

export function calculateSelectedUnits(
  offerings: Array<{ id: string; course?: { credits: number } }>,
  selectedIds: string[],
): { count: number; totalCredits: number } {
  const selected = offerings.filter((o) => selectedIds.includes(o.id));
  const totalCredits = selected.reduce((sum, o) => sum + (o.course?.credits ?? 0), 0);
  return { count: selected.length, totalCredits };
}

describe('Enrollment Role Permissions & Ownership Logic', () => {
  describe('canUserEnroll', () => {
    it('should allow ADMIN and REGISTRAR to access enrollment actions', () => {
      expect(canUserEnroll('ADMIN')).toBe(true);
      expect(canUserEnroll('REGISTRAR')).toBe(true);
    });

    it('should allow STUDENT to access self-service course enrollment', () => {
      expect(canUserEnroll('STUDENT')).toBe(true);
    });

    it('should strictly DISALLOW INSTRUCTOR from accessing enrollment actions', () => {
      expect(canUserEnroll('INSTRUCTOR')).toBe(false);
      expect(canUserEnroll(undefined)).toBe(false);
    });
  });

  describe('canUserDropEnrollment', () => {
    const student1Enrollment = {
      status: 'ENROLLED',
      studentId: 'student-id-1',
    };
    const student2Enrollment = {
      status: 'ENROLLED',
      studentId: 'student-id-2',
    };
    const completedEnrollment = {
      status: 'COMPLETED',
      studentId: 'student-id-1',
    };

    it('should allow student to drop ONLY their own active enrollment', () => {
      expect(canUserDropEnrollment('STUDENT', 'student-id-1', student1Enrollment)).toBe(true);
    });

    it('should strictly PREVENT student from dropping another student active enrollment', () => {
      expect(canUserDropEnrollment('STUDENT', 'student-id-1', student2Enrollment)).toBe(false);
    });

    it('should prevent student from dropping an already COMPLETED or DROPPED subject', () => {
      expect(canUserDropEnrollment('STUDENT', 'student-id-1', completedEnrollment)).toBe(false);
    });

    it('should strictly DISALLOW INSTRUCTOR from dropping student enrollments', () => {
      expect(canUserDropEnrollment('INSTRUCTOR', undefined, student1Enrollment)).toBe(false);
    });

    it('should allow ADMIN and REGISTRAR to drop any active enrollment', () => {
      expect(canUserDropEnrollment('ADMIN', undefined, student1Enrollment)).toBe(true);
      expect(canUserDropEnrollment('REGISTRAR', undefined, student2Enrollment)).toBe(true);
    });
  });

  describe('calculateSelectedUnits (Bulk Course Selection)', () => {
    const mockOfferings = [
      { id: 'off-1', course: { credits: 3 } },
      { id: 'off-2', course: { credits: 4 } },
      { id: 'off-3', course: { credits: 3 } },
    ];

    it('should calculate correct total credits and count for selected courses', () => {
      const summary = calculateSelectedUnits(mockOfferings, ['off-1', 'off-2']);
      expect(summary).toEqual({
        count: 2,
        totalCredits: 7,
      });
    });

    it('should return 0 credits when no courses are selected', () => {
      const summary = calculateSelectedUnits(mockOfferings, []);
      expect(summary).toEqual({
        count: 0,
        totalCredits: 0,
      });
    });
  });
});
