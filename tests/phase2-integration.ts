import assert from 'node:assert/strict';
import {
  assignSupervisorToStudent,
  recordGRCReview,
  recordPreGRCReview,
  saveResearchProposal,
  saveStudent,
  saveSupervisor
} from '@/lib/mutations';
import { prisma } from '@/lib/prisma';
import type { StudentInput, SupervisorInput } from '@/lib/validation';

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const studentIds: string[] = [];
const supervisorIds: string[] = [];
const proposalIds: string[] = [];

function studentInput(label: string, cgpa: number): StudentInput {
  return {
    fullName: `Phase 2 Student ${label}`,
    fatherName: 'Phase 2 Parent',
    rollNumber: `P2-ROLL-${label}-${suffix}`,
    registrationNumber: `P2-REG-${label}-${suffix}`,
    email: `p2-${label}-${suffix}@example.com`,
    phone: '03001234567',
    program: 'MSCS',
    department: 'Computer Science',
    sessionYear: '2026-2028',
    semester: 2,
    cgpa,
    courseworkCompleted: true,
    proposalSubmitted: false,
    currentStatus: 'ACTIVE',
    remarks: 'Phase 2 integration test'
  };
}

function supervisorInput(): SupervisorInput {
  return {
    fullName: `Dr. Phase 2 ${suffix}`,
    designation: 'Professor',
    department: 'Computer Science',
    specialization: 'Research Methods',
    email: `p2-supervisor-${suffix}@example.com`,
    phone: '03007654321',
    maxStudentLimit: 5,
    isActive: true
  };
}

const proposalContent = {
  title: 'A Testable Graduate Research Workflow',
  abstract:
    'This integration proposal contains enough detail to verify the complete Phase 2 workflow and all required server-side transition rules.',
  objectives: 'Verify all required server-side workflow transitions.',
  methodology: 'Database integration testing with transactional assertions.',
  keywords: 'workflow, validation, research',
  supervisorRemarks: 'Integration test proposal',
  attachmentUrl: ''
};

async function expectFailure(action: () => Promise<unknown>, messagePart: string): Promise<void> {
  await assert.rejects(action, (error: unknown) => error instanceof Error && error.message.includes(messagePart));
}

async function cleanup(): Promise<void> {
  await prisma.gRCReview.deleteMany({ where: { proposalId: { in: proposalIds } } });
  await prisma.preGRCReview.deleteMany({ where: { proposalId: { in: proposalIds } } });
  await prisma.researchProposal.deleteMany({ where: { id: { in: proposalIds } } });
  await prisma.supervisorAssignment.deleteMany({
    where: {
      OR: [{ studentId: { in: studentIds } }, { supervisorId: { in: supervisorIds } }]
    }
  });
  await prisma.student.deleteMany({ where: { id: { in: studentIds } } });
  await prisma.supervisor.deleteMany({ where: { id: { in: supervisorIds } } });
  await prisma.$disconnect();
}

async function main(): Promise<void> {
  try {
    const ineligible = await saveStudent(studentInput('ineligible', 2.9));
    const unassigned = await saveStudent(studentInput('unassigned', 3.4));
    const eligible = await saveStudent(studentInput('eligible', 3.7));
    studentIds.push(ineligible.id, unassigned.id, eligible.id);

    const supervisor = await saveSupervisor(supervisorInput());
    supervisorIds.push(supervisor.id);
    await assignSupervisorToStudent({
      studentId: eligible.id,
      supervisorId: supervisor.id,
      remarks: 'Phase 2 assignment'
    });

    await expectFailure(
      () => saveResearchProposal({ studentId: ineligible.id, status: 'DRAFTING', ...proposalContent }),
      'minimum CGPA of 3.00'
    );
    await expectFailure(
      () => saveResearchProposal({ studentId: unassigned.id, status: 'DRAFTING', ...proposalContent }),
      'active supervisor'
    );

    const draft = await saveResearchProposal({
      studentId: eligible.id,
      status: 'DRAFTING',
      ...proposalContent
    });
    proposalIds.push(draft.id);

    await expectFailure(
      () => saveResearchProposal({ studentId: eligible.id, status: 'DRAFTING', ...proposalContent }),
      'already has a research proposal'
    );

    const submitted = await saveResearchProposal({
      id: draft.id,
      studentId: eligible.id,
      status: 'SUBMITTED',
      ...proposalContent
    });
    assert.equal(submitted.status, 'SUBMITTED');
    const submittedStudent = await prisma.student.findUniqueOrThrow({ where: { id: eligible.id } });
    assert.equal(submittedStudent.currentStatus, 'PROPOSAL_SUBMITTED');

    await expectFailure(
      () => recordGRCReview({
        proposalId: draft.id,
        meetingDate: '2026-06-14',
        committeeMembers: 'Dr. One, Dr. Two',
        decision: 'ACCEPTED',
        comments: 'This should be blocked before Pre-GRC clearance.'
      }),
      'requires an APPROVED_FOR_GRC'
    );

    await recordPreGRCReview({
      proposalId: draft.id,
      reviewDate: '2026-06-14',
      decision: 'RETURNED_FOR_CHANGES',
      comments: 'Clarify the research methodology before clearance.',
      requiredChanges: 'Add a stronger sampling plan.',
      attachmentUrl: ''
    });

    const revised = await saveResearchProposal({
      id: draft.id,
      studentId: eligible.id,
      status: 'SUBMITTED',
      ...proposalContent,
      abstract: `${proposalContent.abstract} The methodology has now been clarified.`
    });
    assert.equal(revised.status, 'SUBMITTED');

    await recordPreGRCReview({
      proposalId: draft.id,
      reviewDate: '2026-06-15',
      decision: 'APPROVED_FOR_GRC',
      comments: 'The revised proposal is cleared for formal GRC review.',
      requiredChanges: '',
      attachmentUrl: ''
    });
    const preGRCApprovedStudent = await prisma.student.findUniqueOrThrow({ where: { id: eligible.id } });
    assert.equal(preGRCApprovedStudent.currentStatus, 'PRE_GRC_APPROVED');

    await recordGRCReview({
      proposalId: draft.id,
      meetingDate: '2026-06-16',
      committeeMembers: 'Dr. One, Dr. Two, Dr. Three',
      decision: 'ACCEPTED',
      comments: 'The committee accepts the proposal for research execution.',
      requiredChanges: '',
      nextReviewDate: '',
      attachmentUrl: ''
    });

    const completed = await prisma.researchProposal.findUniqueOrThrow({
      where: { id: draft.id },
      include: { preGRCReviews: true, grcReviews: true }
    });
    assert.equal(completed.status, 'APPROVED');
    assert.equal(completed.preGRCReviews.length, 2);
    assert.equal(completed.grcReviews.length, 1);
    assert.equal(completed.supervisorId, supervisor.id);
    assert.deepEqual(completed.grcReviews[0]?.committeeMembers, ['Dr. One', 'Dr. Two', 'Dr. Three']);
    const grcApprovedStudent = await prisma.student.findUniqueOrThrow({ where: { id: eligible.id } });
    assert.equal(grcApprovedStudent.currentStatus, 'GRC_APPROVED');

    await expectFailure(
      () => saveResearchProposal({
        id: draft.id,
        studentId: eligible.id,
        status: 'SUBMITTED',
        ...proposalContent
      }),
      'locked at its current review stage'
    );

    console.log('Phase 2 database integration checks passed.');
  } finally {
    await cleanup();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
