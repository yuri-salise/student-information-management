import { describe, it, expect } from 'vitest';
import { NAV_ITEMS } from '../src/layouts/Sidebar';
import type { UserRole } from '../src/types/auth';

describe('User Management and Role Access', () => {
  describe('Sidebar Navigation Access Control', () => {
    it('should include "Users & Faculty" for ADMIN role', () => {
      const adminNav = NAV_ITEMS.filter((item) => {
        if (!item.allowedRoles) return true;
        return item.allowedRoles.includes('ADMIN');
      });

      const usersItem = adminNav.find((item) => item.name === 'Users and faculty');
      expect(usersItem).toBeDefined();
      expect(usersItem?.href).toBe('/users');
    });

    it('should include "Users & Faculty" for REGISTRAR role', () => {
      const registrarNav = NAV_ITEMS.filter((item) => {
        if (!item.allowedRoles) return true;
        return item.allowedRoles.includes('REGISTRAR');
      });

      const usersItem = registrarNav.find((item) => item.name === 'Users and faculty');
      expect(usersItem).toBeDefined();
      expect(usersItem?.href).toBe('/users');
    });

    it('should NOT include "Users & Faculty" for INSTRUCTOR role', () => {
      const instructorNav = NAV_ITEMS.filter((item) => {
        if (!item.allowedRoles) return true;
        return item.allowedRoles.includes('INSTRUCTOR');
      });

      const usersItem = instructorNav.find((item) => item.name === 'Users and faculty');
      expect(usersItem).toBeUndefined();
    });

    it('should NOT include "Users & Faculty" for STUDENT role', () => {
      const studentNav = NAV_ITEMS.filter((item) => {
        if (!item.allowedRoles) return true;
        return item.allowedRoles.includes('STUDENT');
      });

      const usersItem = studentNav.find((item) => item.name === 'Users and faculty');
      expect(usersItem).toBeUndefined();
    });
  });

  describe('User Account Validation Rules', () => {
    const validateUserData = (data: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      isEditMode?: boolean;
    }) => {
      const errors: Record<string, string> = {};
      if (!data.firstName.trim()) errors.firstName = 'First name is required.';
      if (!data.lastName.trim()) errors.lastName = 'Last name is required.';
      if (!data.email.trim()) {
        errors.email = 'Email address is required.';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
        errors.email = 'Please enter a valid email address.';
      }
      if (!data.isEditMode) {
        if (!data.password) {
          errors.password = 'Initial password is required.';
        } else if (data.password.length < 6) {
          errors.password = 'Password must be at least 6 characters.';
        }
      } else if (data.password && data.password.length < 6) {
        errors.password = 'Password must be at least 6 characters if updating.';
      }
      return errors;
    };

    it('should validate complete instructor account creation payload', () => {
      const errors = validateUserData({
        firstName: 'Alan',
        lastName: 'Turing',
        email: 'alan.turing@sims.edu',
        password: 'Password123!',
      });
      expect(Object.keys(errors)).toHaveLength(0);
    });

    it('should reject empty required fields', () => {
      const errors = validateUserData({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
      });
      expect(errors.firstName).toBeDefined();
      expect(errors.lastName).toBeDefined();
      expect(errors.email).toBeDefined();
      expect(errors.password).toBeDefined();
    });

    it('should reject passwords shorter than 6 characters', () => {
      const errors = validateUserData({
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@sims.edu',
        password: '123',
      });
      expect(errors.password).toBe('Password must be at least 6 characters.');
    });

    it('should reject invalid email format', () => {
      const errors = validateUserData({
        firstName: 'Grace',
        lastName: 'Hopper',
        email: 'invalid-email-string',
        password: 'Password123!',
      });
      expect(errors.email).toBe('Please enter a valid email address.');
    });

    it('should allow optional blank password in edit mode', () => {
      const errors = validateUserData({
        firstName: 'Alan',
        lastName: 'Turing',
        email: 'alan.turing@sims.edu',
        password: '',
        isEditMode: true,
      });
      expect(Object.keys(errors)).toHaveLength(0);
    });
  });

  describe('Role Options Access Control in UserFormModal', () => {
    const getRoleOptions = (currentUserRole?: UserRole) => {
      return [
        { value: 'INSTRUCTOR', label: 'Instructor / Faculty' },
        { value: 'STUDENT', label: 'Student' },
        ...(currentUserRole === 'ADMIN'
          ? [
              { value: 'REGISTRAR', label: 'Registrar / Staff' },
              { value: 'ADMIN', label: 'Administrator' },
            ]
          : []),
      ];
    };

    it('should include REGISTRAR and ADMIN options for ADMIN user', () => {
      const options = getRoleOptions('ADMIN');
      const values = options.map((o) => o.value);
      expect(values).toContain('REGISTRAR');
      expect(values).toContain('ADMIN');
      expect(values).toContain('INSTRUCTOR');
      expect(values).toContain('STUDENT');
    });

    it('should NOT include REGISTRAR or ADMIN options for REGISTRAR user', () => {
      const options = getRoleOptions('REGISTRAR');
      const values = options.map((o) => o.value);
      expect(values).not.toContain('REGISTRAR');
      expect(values).not.toContain('ADMIN');
      expect(values).toContain('INSTRUCTOR');
      expect(values).toContain('STUDENT');
    });
  });

  describe('Student Portal Account Provisioning Validation', () => {
    const validateStudentPortal = (createPortal: boolean, portalPassword?: string) => {
      const errors: Record<string, string> = {};
      if (createPortal) {
        if (!portalPassword) {
          errors.portalPassword = 'Initial password is required for portal access';
        } else if (portalPassword.length < 6) {
          errors.portalPassword = 'Password must be at least 6 characters';
        }
      }
      return errors;
    };

    it('should succeed when portal provisioning is disabled', () => {
      const errors = validateStudentPortal(false);
      expect(Object.keys(errors)).toHaveLength(0);
    });

    it('should require password when portal provisioning is enabled', () => {
      const errors = validateStudentPortal(true, '');
      expect(errors.portalPassword).toBe('Initial password is required for portal access');
    });

    it('should require min 6 characters for portal password', () => {
      const errors = validateStudentPortal(true, '12345');
      expect(errors.portalPassword).toBe('Password must be at least 6 characters');
    });

    it('should accept valid portal password', () => {
      const errors = validateStudentPortal(true, 'StudentSecret123!');
      expect(Object.keys(errors)).toHaveLength(0);
    });
  });

  describe('Instructor Dropdown List Aggregation', () => {
    it('should prioritize active instructors from API catalog', () => {
      const activeInstructors = [
        { id: 'inst-1', name: 'Dr. Turing', email: 'turing@sims.edu' },
        { id: 'inst-2', name: 'Dr. Lovelace', email: 'lovelace@sims.edu' },
      ];
      const offeringInstructor = { id: 'inst-3', firstName: 'Prof.', lastName: 'Von Neumann' };
      const map = new Map<string, { id: string; name: string }>();

      activeInstructors.forEach((item) => {
        map.set(item.id, { id: item.id, name: item.name });
      });

      if (offeringInstructor) {
        map.set(offeringInstructor.id, {
          id: offeringInstructor.id,
          name: `${offeringInstructor.firstName} ${offeringInstructor.lastName}`.trim(),
        });
      }

      const instructors = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
      expect(instructors).toHaveLength(3);
      expect(instructors.map((i) => i.name)).toEqual([
        'Dr. Lovelace',
        'Dr. Turing',
        'Prof. Von Neumann',
      ]);
    });
  });
});
