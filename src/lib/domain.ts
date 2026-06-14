import type { Student, Supervisor, SupervisorAssignment } from '@prisma/client';

export function isStudentEligible(student: Pick<Student, 'cgpa'>): boolean {
  return student.cgpa >= 3;
}

export function countActiveAssignments(assignments: SupervisorAssignment[]): number {
  return assignments.filter((assignment) => assignment.isActive).length;
}

export function getSupervisorLoad(supervisor: Pick<Supervisor, 'maxStudentLimit'>, activeAssignmentCount: number): string {
  return `${activeAssignmentCount}/${supervisor.maxStudentLimit}`;
}

export function getSupervisorOptionLabel(
  supervisor: Pick<Supervisor, 'fullName' | 'maxStudentLimit'>,
  activeAssignmentCount: number
): string {
  const load = getSupervisorLoad(supervisor, activeAssignmentCount);

  return `${supervisor.fullName} — ${isSupervisorFull(supervisor, activeAssignmentCount) ? `Full ${load}` : load}`;
}

export function isSupervisorFull(supervisor: Pick<Supervisor, 'maxStudentLimit'>, activeAssignmentCount: number): boolean {
  return activeAssignmentCount >= supervisor.maxStudentLimit;
}

export function canSupervisorAcceptAssignment(
  supervisor: Pick<Supervisor, 'isActive' | 'maxStudentLimit'>,
  activeAssignmentCount: number
): boolean {
  return supervisor.isActive && !isSupervisorFull(supervisor, activeAssignmentCount);
}

export function activeAssignmentForStudent(assignments: SupervisorAssignment[]): SupervisorAssignment | null {
  return assignments.find((assignment) => assignment.isActive) ?? null;
}
