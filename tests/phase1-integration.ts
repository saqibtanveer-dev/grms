import assert from 'node:assert/strict';
import { Prisma } from '@prisma/client';
import {
  assignSupervisorToStudent,
  removeStudent,
  removeSupervisor,
  saveStudent,
  saveSupervisor
} from '@/lib/mutations';
import { prisma } from '@/lib/prisma';
import { getDashboardSummary } from '@/lib/queries';
import type { StudentInput, SupervisorInput } from '@/lib/validation';

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const studentIds: string[] = [];
const supervisorIds: string[] = [];

function studentInput(label: string, cgpa: number): StudentInput {
  return {
    fullName: `Integration Student ${label}`,
    fatherName: 'Integration Parent',
    rollNumber: `ROLL-${label}-${suffix}`,
    registrationNumber: `REG-${label}-${suffix}`,
    email: `student-${label}-${suffix}@example.com`,
    phone: '03001234567',
    program: 'MSCS',
    department: 'Computer Science',
    sessionYear: '2026-2028',
    semester: 1,
    cgpa,
    courseworkCompleted: true,
    proposalSubmitted: true,
    currentStatus: 'ACTIVE',
    remarks: 'Phase 1 integration test'
  };
}

function supervisorInput(label: string, maxStudentLimit = 1): SupervisorInput {
  return {
    fullName: `Dr. Integration ${label}`,
    designation: 'Professor',
    department: 'Computer Science',
    specialization: 'Software Engineering',
    email: `supervisor-${label}-${suffix}@example.com`,
    phone: '03007654321',
    maxStudentLimit,
    isActive: true
  };
}

async function expectFailure(action: () => Promise<unknown>, messagePart: string): Promise<void> {
  await assert.rejects(action, (error: unknown) => {
    return error instanceof Error && error.message.includes(messagePart);
  });
}

async function cleanup(): Promise<void> {
  await prisma.supervisorAssignment.deleteMany({
    where: {
      OR: [
        { studentId: { in: studentIds } },
        { supervisorId: { in: supervisorIds } }
      ]
    }
  });
  await prisma.student.deleteMany({ where: { id: { in: studentIds } } });
  await prisma.supervisor.deleteMany({ where: { id: { in: supervisorIds } } });
  await prisma.$disconnect();
}

async function main(): Promise<void> {
  try {
    const crudStudent = await saveStudent(studentInput('crud', 3.2));
    studentIds.push(crudStudent.id);
    const updatedStudent = await saveStudent({
      ...studentInput('crud', 3.2),
      id: crudStudent.id,
      fullName: 'Integration Student Updated'
    });
    assert.equal(updatedStudent.fullName, 'Integration Student Updated');
    await removeStudent(crudStudent.id);
    studentIds.splice(studentIds.indexOf(crudStudent.id), 1);

    const crudSupervisor = await saveSupervisor(supervisorInput('crud', 2));
    supervisorIds.push(crudSupervisor.id);
    const updatedSupervisor = await saveSupervisor({
      ...supervisorInput('crud', 3),
      id: crudSupervisor.id,
      specialization: 'Data Engineering'
    });
    assert.equal(updatedSupervisor.maxStudentLimit, 3);
    await removeSupervisor(crudSupervisor.id);
    supervisorIds.splice(supervisorIds.indexOf(crudSupervisor.id), 1);

    const ineligibleStudent = await saveStudent(studentInput('ineligible', 2.99));
    const eligibleStudent = await saveStudent(studentInput('eligible', 3.5));
    const secondEligibleStudent = await saveStudent(studentInput('second', 3.1));
    studentIds.push(ineligibleStudent.id, eligibleStudent.id, secondEligibleStudent.id);

    const firstSupervisor = await saveSupervisor(supervisorInput('first'));
    const secondSupervisor = await saveSupervisor(supervisorInput('second'));
    supervisorIds.push(firstSupervisor.id, secondSupervisor.id);

    await expectFailure(
      () => assignSupervisorToStudent({
        studentId: ineligibleStudent.id,
        supervisorId: firstSupervisor.id,
        remarks: ''
      }),
      'minimum CGPA of 3.00'
    );

    await assignSupervisorToStudent({
      studentId: eligibleStudent.id,
      supervisorId: firstSupervisor.id,
      remarks: 'Initial assignment'
    });

    await expectFailure(
      () => assignSupervisorToStudent({
        studentId: secondEligibleStudent.id,
        supervisorId: firstSupervisor.id,
        remarks: ''
      }),
      'is full'
    );

    await saveSupervisor({
      ...supervisorInput('first', 2),
      id: firstSupervisor.id
    });
    await assignSupervisorToStudent({
      studentId: secondEligibleStudent.id,
      supervisorId: firstSupervisor.id,
      remarks: 'Second active assignment'
    });

    await expectFailure(
      () => saveSupervisor({
        ...supervisorInput('first', 1),
        id: firstSupervisor.id,
        maxStudentLimit: 1
      }),
      'current active load'
    );

    await assignSupervisorToStudent({
      studentId: eligibleStudent.id,
      supervisorId: secondSupervisor.id,
      remarks: 'Reassignment'
    });

    const assignmentHistory = await prisma.supervisorAssignment.findMany({
      where: { studentId: eligibleStudent.id },
      orderBy: { assignedAt: 'asc' }
    });
    assert.equal(assignmentHistory.length, 2);
    assert.equal(assignmentHistory.filter((assignment) => assignment.isActive).length, 1);
    assert.equal(assignmentHistory[0]?.isActive, false);
    assert.ok(assignmentHistory[0]?.endedAt);

    await assert.rejects(
      () => prisma.supervisorAssignment.create({
        data: {
          studentId: eligibleStudent.id,
          supervisorId: firstSupervisor.id,
          isActive: true
        }
      }),
      (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
    );

    const summary = await getDashboardSummary();
    const [
      totalStudents,
      totalSupervisors,
      eligibleStudents,
      activeAssignments,
      totalProposals,
      preGRCCleared,
      grcApproved,
      totalProgressReviews,
      thesisInProgressStudents,
      delayedStudentRows,
      pendingProgressReviews
    ] = await prisma.$transaction([
      prisma.student.count(),
      prisma.supervisor.count(),
      prisma.student.count({ where: { cgpa: { gte: 3 } } }),
      prisma.supervisorAssignment.count({ where: { isActive: true } }),
      prisma.researchProposal.count(),
      prisma.student.count({ where: { currentStatus: 'PRE_GRC_APPROVED' } }),
      prisma.student.count({ where: { currentStatus: 'GRC_APPROVED' } }),
      prisma.progressReview.count(),
      prisma.student.count({ where: { currentStatus: 'THESIS_IN_PROGRESS' } }),
      prisma.progressReview.findMany({
        where: { status: 'DELAYED' },
        distinct: ['studentId'],
        select: { studentId: true }
      }),
      prisma.progressReview.count({ where: { status: 'PENDING' } })
    ]);
    assert.deepEqual(summary, {
      totalStudents,
      totalSupervisors,
      eligibleStudents,
      activeAssignments,
      totalProposals,
      preGRCCleared,
      grcApproved,
      totalProgressReviews,
      thesisInProgressStudents,
      delayedStudents: delayedStudentRows.length,
      pendingProgressReviews
    });

    console.log('Phase 1 database integration checks passed.');
  } finally {
    await cleanup();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
