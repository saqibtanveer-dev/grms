import { Prisma, StudentStatus } from '@prisma/client';
import { prisma } from './prisma';
import { assignmentSchema, studentSchema, supervisorSchema, type AssignmentInput, type StudentInput, type SupervisorInput } from './validation';
import { canSupervisorAcceptAssignment, isStudentEligible } from './domain';

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  return value.trim() ? value.trim() : null;
}

export async function saveStudent(input: StudentInput) {
  const parsed = studentSchema.parse(input);
  const payload = {
    fullName: parsed.fullName,
    fatherName: parsed.fatherName,
    rollNumber: parsed.rollNumber,
    registrationNumber: parsed.registrationNumber,
    email: parsed.email,
    phone: parsed.phone,
    program: parsed.program,
    department: parsed.department,
    sessionYear: parsed.sessionYear,
    semester: parsed.semester,
    cgpa: parsed.cgpa,
    courseworkCompleted: parsed.courseworkCompleted,
    proposalSubmitted: parsed.proposalSubmitted,
    currentStatus: parsed.currentStatus as StudentStatus,
    remarks: normalizeOptionalText(parsed.remarks)
  } satisfies Prisma.StudentUncheckedCreateInput;

  if (parsed.id) {
    return prisma.student.update({ where: { id: parsed.id }, data: payload });
  }

  return prisma.student.create({ data: payload });
}

export async function removeStudent(id: string) {
  const assignmentCount = await prisma.supervisorAssignment.count({ where: { studentId: id } });

  if (assignmentCount > 0) {
    throw new Error('Students with assignment history cannot be deleted');
  }

  return prisma.student.delete({ where: { id } });
}

export async function saveSupervisor(input: SupervisorInput) {
  const parsed = supervisorSchema.parse(input);
  const payload = {
    fullName: parsed.fullName,
    designation: parsed.designation,
    department: parsed.department,
    specialization: parsed.specialization,
    email: parsed.email,
    phone: parsed.phone,
    maxStudentLimit: parsed.maxStudentLimit,
    isActive: parsed.isActive
  } satisfies Prisma.SupervisorUncheckedCreateInput;

  if (parsed.id) {
    return prisma.supervisor.update({ where: { id: parsed.id }, data: payload });
  }

  return prisma.supervisor.create({ data: payload });
}

export async function removeSupervisor(id: string) {
  const assignmentCount = await prisma.supervisorAssignment.count({ where: { supervisorId: id } });

  if (assignmentCount > 0) {
    throw new Error('Supervisors with assignment history cannot be deleted');
  }

  return prisma.supervisor.delete({ where: { id } });
}

export async function assignSupervisorToStudent(input: AssignmentInput) {
  const parsed = assignmentSchema.parse(input);

  return prisma.$transaction(
    async (transaction) => {
      const student = await transaction.student.findUnique({
        where: { id: parsed.studentId },
        include: {
          assignments: {
            where: { isActive: true },
            include: { supervisor: true }
          }
        }
      });

      if (!student) {
        throw new Error('Student not found');
      }

      const supervisor = await transaction.supervisor.findUnique({
        where: { id: parsed.supervisorId },
        include: {
          assignments: {
            where: { isActive: true }
          }
        }
      });

      if (!supervisor) {
        throw new Error('Supervisor not found');
      }

      if (!isStudentEligible(student)) {
        throw new Error('Only students with CGPA 3.0 or above can be assigned');
      }

      const currentAssignment = student.assignments[0] ?? null;

      if (currentAssignment?.supervisorId === supervisor.id) {
        return currentAssignment;
      }

      const activeStudentCount = supervisor.assignments.length;

      if (!canSupervisorAcceptAssignment(supervisor, activeStudentCount)) {
        throw new Error(
          supervisor.isActive
            ? 'Supervisor has reached the maximum active student limit'
            : 'Selected supervisor is inactive'
        );
      }

      if (currentAssignment) {
        await transaction.supervisorAssignment.update({
          where: { id: currentAssignment.id },
          data: {
            isActive: false,
            endedAt: new Date()
          }
        });
      }

      return transaction.supervisorAssignment.create({
        data: {
          studentId: student.id,
          supervisorId: supervisor.id,
          isActive: true,
          assignedAt: new Date(),
          remarks: normalizeOptionalText(parsed.remarks)
        }
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}

export async function getActiveAssignmentCountForSupervisor(supervisorId: string) {
  return prisma.supervisorAssignment.count({
    where: {
      supervisorId,
      isActive: true
    }
  });
}
