import { describe, it, expect, beforeEach } from 'vitest';
import { StudentIsolationGuard } from './student-isolation.guard.js';
import { ForbiddenException, ExecutionContext } from '@nestjs/common';

describe('StudentIsolationGuard', () => {
  let guard: StudentIsolationGuard;

  beforeEach(() => {
    guard = new StudentIsolationGuard();
  });

  const createMockContext = (user: any, params: any): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          user,
          params,
        }),
      }),
    } as any;
  };

  it('should allow ADMIN institution-wide access regardless of student ID', () => {
    const context = createMockContext(
      { id: 'admin-1', role: 'ADMIN' },
      { id: 'student-99' },
    );
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow REGISTRAR institution-wide access regardless of student ID', () => {
    const context = createMockContext(
      { id: 'reg-1', role: 'REGISTRAR' },
      { studentId: 'student-99' },
    );
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow STUDENT accessing their own student ID', () => {
    const context = createMockContext(
      { id: 'user-1', role: 'STUDENT', student: { id: 'student-123' } },
      { studentId: 'student-123' },
    );
    expect(guard.canActivate(context)).toBe(true);
  });

  it('INVARIANT: should throw ForbiddenException when STUDENT attempts to access another student ID', () => {
    const context = createMockContext(
      { id: 'user-1', role: 'STUDENT', student: { id: 'student-123' } },
      { studentId: 'student-victim-456' },
    );
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('refuses a STUDENT account that has no linked student profile', () => {
    const context = createMockContext(
      { id: 'user-1', role: 'STUDENT', student: null },
      { studentId: 'student-123' },
    );
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
