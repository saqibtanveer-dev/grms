import assert from 'node:assert/strict';
import {
  assignSupervisorToStudent,
  recordGRCReview,
  recordPreGRCReview,
  saveProgressReview,
  saveResearchProposal,
  saveStudent,
  saveSupervisor
} from '@/lib/mutations';
import { prisma } from '@/lib/prisma';
import type { ProgressReviewInput, StudentInput, SupervisorInput } from '@/lib/validation';

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const studentIds: string[] = [];
const supervisorIds: string[] = [];
const proposalIds: string[] = [];
const progressReviewIds: string[] = [];

function studentInput(label: string): StudentInput {
  return {
    fullName: `Phase 3 Student ${label}`,
    fatherName: 'Phase 3 Parent',
    rollNumber: `P3-ROLL-${label}-${suffix}`,
    registrationNumber: `P3-REG-${label}-${suffix}`,
    email: `p3-${label}-${suffix}@example.com`,
    phone: '03001234567',
    program: 'MSCS',
    department: 'Computer Science',
    sessionYear: '2026-2028',
    semester: 3,
    cgpa: 3.5,
    courseworkCompleted: true,
    proposalSubmitted: false,
    currentStatus: 'ACTIVE',
    remarks: 'Phase 3 integration test'
  };
}

function supervisorInput(): SupervisorInput {
  return {
    fullName: `Dr. Phase 3 ${suffix}`,
    designation: 'Professor',
    department: 'Computer Science',
    specialization: 'Research Methods',
    email: `p3-supervisor-${suffix}@example.com`,
    phone: '03007654321',
    maxStudentLimit: 5,
    isActive: true
  };
}

const proposalContent = {
  title: 'Phase 3 Thesis Progress Tracking',
  abstract: 'A proposal used to verify progress review eligibility and status transitions.',
  objectives: 'Verify progress review business rules.',
  methodology: 'Transactional database integration tests.',
  keywords: 'progress, thesis, review',
  supervisorRemarks: '',
  attachmentUrl: ''
};

function progressInput(studentId: string): ProgressReviewInput {
  return {
    studentId,
    reviewType: 'THREE_MONTH',
    reviewDate: '2026-06-14',
    progressPercentage: 30,
    presentationDone: true,
    supervisorRemarks: 'Progress is satisfactory.',
    studentIssues: '',
    nextDeadline: '2026-09-14',
    status: 'SATISFACTORY',
    attachmentUrl: ''
  };
}

async function expectFailure(action: () => Promise<unknown>, messagePart: string): Promise<void> {
  await assert.rejects(action, (error: unknown) => error instanceof Error && error.message.includes(messagePart));
}

async function prepareProposal(studentId: string, supervisorId: string, grcDecision: 'ACCEPTED' | 'REJECTED') {
  await assignSupervisorToStudent({ studentId, supervisorId, remarks: 'Phase 3 assignment' });
  const proposal = await saveResearchProposal({
    studentId,
    status: 'SUBMITTED',
    ...proposalContent
  });
  proposalIds.push(proposal.id);
  await recordPreGRCReview({
    proposalId: proposal.id,
    reviewDate: '2026-06-12',
    decision: 'APPROVED_FOR_GRC',
    comments: 'Approved for GRC.',
    requiredChanges: '',
    attachmentUrl: ''
  });
  await recordGRCReview({
    proposalId: proposal.id,
    meetingDate: '2026-06-13',
    committeeMembers: 'Dr. One, Dr. Two',
    decision: grcDecision,
    comments: `GRC decision: ${grcDecision}`,
    requiredChanges: '',
    nextReviewDate: '',
    attachmentUrl: ''
  });
  return proposal;
}

async function cleanup(): Promise<void> {
  await prisma.progressReview.deleteMany({ where: { id: { in: progressReviewIds } } });
  await prisma.gRCReview.deleteMany({ where: { proposalId: { in: proposalIds } } });
  await prisma.preGRCReview.deleteMany({ where: { proposalId: { in: proposalIds } } });
  await prisma.researchProposal.deleteMany({ where: { id: { in: proposalIds } } });
  await prisma.supervisorAssignment.deleteMany({
    where: { OR: [{ studentId: { in: studentIds } }, { supervisorId: { in: supervisorIds } }] }
  });
  await prisma.student.deleteMany({ where: { id: { in: studentIds } } });
  await prisma.supervisor.deleteMany({ where: { id: { in: supervisorIds } } });
  await prisma.$disconnect();
}

async function main(): Promise<void> {
  try {
    const supervisor = await saveSupervisor(supervisorInput());
    supervisorIds.push(supervisor.id);

    const noGRCStudent = await saveStudent(studentInput('no-grc'));
    const rejectedStudent = await saveStudent(studentInput('rejected'));
    const acceptedStudent = await saveStudent(studentInput('accepted'));
    const unassignedStudent = await saveStudent(studentInput('unassigned'));
    studentIds.push(noGRCStudent.id, rejectedStudent.id, acceptedStudent.id, unassignedStudent.id);

    await assignSupervisorToStudent({
      studentId: noGRCStudent.id,
      supervisorId: supervisor.id,
      remarks: ''
    });
    await expectFailure(
      () => saveProgressReview(progressInput(noGRCStudent.id)),
      'requires a latest GRC decision'
    );

    await prepareProposal(rejectedStudent.id, supervisor.id, 'REJECTED');
    await expectFailure(
      () => saveProgressReview(progressInput(rejectedStudent.id)),
      'requires a latest GRC decision'
    );

    await prepareProposal(acceptedStudent.id, supervisor.id, 'ACCEPTED');
    const acceptedAssignment = await prisma.supervisorAssignment.findFirstOrThrow({
      where: { studentId: acceptedStudent.id, isActive: true }
    });

    await prepareProposal(unassignedStudent.id, supervisor.id, 'ACCEPTED');
    await prisma.supervisorAssignment.update({
      where: {
        id: await prisma.supervisorAssignment.findFirstOrThrow({
          where: { studentId: unassignedStudent.id, isActive: true },
          select: { id: true }
        }).then((assignment) => assignment.id)
      },
      data: { isActive: false, endedAt: new Date() }
    });
    await expectFailure(
      () => saveProgressReview(progressInput(unassignedStudent.id)),
      'active supervisor assignment'
    );

    await expectFailure(
      () => saveProgressReview({ ...progressInput(acceptedStudent.id), progressPercentage: -1 }),
      'cannot be below 0'
    );
    await expectFailure(
      () => saveProgressReview({ ...progressInput(acceptedStudent.id), progressPercentage: 101 }),
      'cannot exceed 100'
    );
    await expectFailure(
      () =>
        saveProgressReview({
          ...progressInput(acceptedStudent.id),
          status: 'DELAYED',
          supervisorRemarks: ''
        }),
      'Supervisor remarks are required'
    );
    await expectFailure(
      () =>
        saveProgressReview({
          ...progressInput(acceptedStudent.id),
          status: 'NEEDS_IMPROVEMENT',
          supervisorRemarks: ''
        }),
      'Supervisor remarks are required'
    );

    const review = await saveProgressReview(progressInput(acceptedStudent.id));
    progressReviewIds.push(review.id);
    assert.equal(review.supervisorId, acceptedAssignment.supervisorId);

    const savedStudent = await prisma.student.findUniqueOrThrow({
      where: { id: acceptedStudent.id }
    });
    assert.equal(savedStudent.currentStatus, 'THESIS_IN_PROGRESS');

    const updated = await saveProgressReview({
      ...progressInput(acceptedStudent.id),
      id: review.id,
      reviewType: 'SIX_MONTH',
      progressPercentage: 60,
      presentationDone: false,
      status: 'NEEDS_IMPROVEMENT',
      supervisorRemarks: 'Literature review needs stronger synthesis.'
    });
    assert.equal(updated.progressPercentage, 60);
    assert.equal(updated.reviewType, 'SIX_MONTH');

    console.log('Phase 3 database integration checks passed.');
  } finally {
    await cleanup();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
