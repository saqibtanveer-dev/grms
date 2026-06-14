import { describe, expect, it } from 'vitest';
import {
  activeAssignmentForStudent,
  canSupervisorAcceptAssignment,
  getSupervisorOptionLabel,
  isStudentEligible
} from '@/lib/domain';
import { assignmentSchema } from '@/lib/validation';

describe('assignment rules', () => {
  it('blocks students with CGPA below 3.0', () => {
    expect(isStudentEligible({ cgpa: 2.75 })).toBe(false);
    expect(isStudentEligible({ cgpa: 3 })).toBe(true);
  });

  it('blocks supervisors that have reached their maximum student limit', () => {
    expect(canSupervisorAcceptAssignment({ isActive: true, maxStudentLimit: 5 }, 5)).toBe(false);
    expect(canSupervisorAcceptAssignment({ isActive: true, maxStudentLimit: 5 }, 4)).toBe(true);
    expect(canSupervisorAcceptAssignment({ isActive: false, maxStudentLimit: 5 }, 0)).toBe(false);
  });

  it('formats supervisor load labels for available and full supervisors', () => {
    expect(getSupervisorOptionLabel({ fullName: 'Dr. Ahmad', maxStudentLimit: 5 }, 3)).toBe('Dr. Ahmad — 3/5');
    expect(getSupervisorOptionLabel({ fullName: 'Dr. Sana', maxStudentLimit: 5 }, 5)).toBe('Dr. Sana — Full 5/5');
  });

  it('identifies the single active supervisor assignment for a student', () => {
    const assignments = [
      {
        id: 'history',
        studentId: 'student-1',
        supervisorId: 'supervisor-1',
        assignedAt: new Date('2026-01-01'),
        endedAt: new Date('2026-02-01'),
        isActive: false,
        remarks: null,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-02-01')
      },
      {
        id: 'active',
        studentId: 'student-1',
        supervisorId: 'supervisor-2',
        assignedAt: new Date('2026-02-01'),
        endedAt: null,
        isActive: true,
        remarks: null,
        createdAt: new Date('2026-02-01'),
        updatedAt: new Date('2026-02-01')
      }
    ];

    expect(activeAssignmentForStudent(assignments)?.id).toBe('active');
  });

  it('requires supervisor selection by database ID', () => {
    expect(
      assignmentSchema.safeParse({
        studentId: 'student-1',
        supervisorId: '',
        remarks: ''
      }).success
    ).toBe(false);

    expect(
      assignmentSchema.safeParse({
        studentId: 'student-1',
        supervisorId: 'supervisor-1',
        remarks: ''
      }).success
    ).toBe(true);

    expect(
      assignmentSchema.safeParse({
        studentId: 'student-1',
        supervisorId: 'supervisor-1',
        supervisorName: 'Typed manually'
      }).success
    ).toBe(false);
  });
});
