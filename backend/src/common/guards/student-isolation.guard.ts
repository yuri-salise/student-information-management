import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class StudentIsolationGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return true;
    }

    // Admins and Registrars have institution-wide access
    if (user.role === 'ADMIN' || user.role === 'REGISTRAR') {
      return true;
    }

    // If the authenticated user is a student, enforce strict ownership
    if (user.role === 'STUDENT') {
      const studentProfileId = user.student?.id;
      const targetStudentId = request.params.studentId || request.params.id;

      if (targetStudentId && studentProfileId && targetStudentId !== studentProfileId) {
        throw new ForbiddenException(
          'Object-level access violation: You cannot access or modify records of another student.',
        );
      }
    }

    return true;
  }
}
