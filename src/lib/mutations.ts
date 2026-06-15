import {
  GRCDecision,
  PreGRCDecision,
  Prisma,
  ProgressReviewStatus,
  ProgressReviewType,
  ProposalStatus,
  StudentStatus
} from '@prisma/client';
import { prisma } from './prisma';
import {
  assignmentSchema,
  grcReviewSchema,
  preGRCReviewSchema,
  progressReviewSchema,
  proposalSchema,
  studentSchema,
  supervisorSchema,
  type AssignmentInput,
  type GRCReviewInput,
  type PreGRCReviewInput,
  type ProgressReviewInput,
  type ProposalInput,
  type StudentInput,
  type SupervisorInput
} from './validation';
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

  const proposalCount = await prisma.researchProposal.count({ where: { studentId: id } });

  if (proposalCount > 0) {
    throw new Error('Students with proposal history cannot be deleted');
  }

  const progressReviewCount = await prisma.progressReview.count({ where: { studentId: id } });

  if (progressReviewCount > 0) {
    throw new Error('Students with progress review history cannot be deleted');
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
    return prisma.$transaction(
      async (transaction) => {
        await transaction.$executeRaw`
          SELECT pg_advisory_xact_lock(hashtext(${`supervisor:${parsed.id}`}))
        `;

        const activeStudentCount = await transaction.supervisorAssignment.count({
          where: {
            supervisorId: parsed.id,
            isActive: true
          }
        });

        if (parsed.maxStudentLimit < activeStudentCount) {
          throw new Error(
            `Maximum student limit cannot be lower than the current active load (${activeStudentCount})`
          );
        }

        return transaction.supervisor.update({ where: { id: parsed.id }, data: payload });
      },
      {
        maxWait: 10000,
        timeout: 20000,
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable
      }
    );
  }

  return prisma.supervisor.create({ data: payload });
}

export async function removeSupervisor(id: string) {
  const assignmentCount = await prisma.supervisorAssignment.count({ where: { supervisorId: id } });

  if (assignmentCount > 0) {
    throw new Error('Supervisors with assignment history cannot be deleted');
  }

  const progressReviewCount = await prisma.progressReview.count({ where: { supervisorId: id } });

  if (progressReviewCount > 0) {
    throw new Error('Supervisors with progress review history cannot be deleted');
  }

  return prisma.supervisor.delete({ where: { id } });
}

export async function assignSupervisorToStudent(input: AssignmentInput) {
  const parsed = assignmentSchema.parse(input);

  return prisma.$transaction(
    async (transaction) => {
      await transaction.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${`student:${parsed.studentId}`}))
      `;
      await transaction.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${`supervisor:${parsed.supervisorId}`}))
      `;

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
        throw new Error('Selected student was not found in the database');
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
        throw new Error('Selected supervisor was not found in the database');
      }

      if (!isStudentEligible(student)) {
        throw new Error(`Student CGPA is ${student.cgpa.toFixed(2)}. A minimum CGPA of 3.00 is required`);
      }

      const currentAssignment = student.assignments[0] ?? null;

      if (currentAssignment?.supervisorId === supervisor.id) {
        return currentAssignment;
      }

      const activeStudentCount = supervisor.assignments.length;

      if (!canSupervisorAcceptAssignment(supervisor, activeStudentCount)) {
        throw new Error(
          supervisor.isActive
            ? `${supervisor.fullName} is full (${activeStudentCount}/${supervisor.maxStudentLimit})`
            : `${supervisor.fullName} is inactive and cannot receive assignments`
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
      maxWait: 10000,
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}

export async function saveResearchProposal(input: ProposalInput) {
  const parsed = proposalSchema.parse(input);

  return prisma.$transaction(
    async (transaction) => {
      await transaction.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${`student:${parsed.studentId}`}))
      `;

      const student = await transaction.student.findUnique({
        where: { id: parsed.studentId },
        include: {
          assignments: {
            where: { isActive: true },
            take: 1,
            include: {
              supervisor: true
            }
          },
          researchProposal: true
        }
      });

      if (!student) {
        throw new Error('Selected student was not found in the database');
      }

      if (!isStudentEligible(student)) {
        throw new Error(`Student CGPA is ${student.cgpa.toFixed(2)}. A minimum CGPA of 3.00 is required`);
      }

      if (
        ([StudentStatus.INACTIVE, StudentStatus.GRADUATED, StudentStatus.DROPPED] as StudentStatus[]).includes(
          student.currentStatus
        )
      ) {
        throw new Error('Only active research students can create or submit a proposal');
      }

      const activeAssignment = student.assignments[0] ?? null;

      if (!activeAssignment) {
        throw new Error('Student must have an active supervisor before creating a research proposal');
      }

      if (!activeAssignment.supervisor.isActive) {
        throw new Error('The assigned supervisor is inactive. Assign an active supervisor first');
      }

      const existing = student.researchProposal;

      if (parsed.id && existing?.id !== parsed.id) {
        throw new Error('The selected proposal does not belong to this student');
      }

      if (!parsed.id && existing) {
        throw new Error('This student already has a research proposal');
      }

      if (existing && ([ProposalStatus.APPROVED, ProposalStatus.REJECTED] as ProposalStatus[]).includes(existing.status)) {
        throw new Error('This proposal is locked at its current review stage');
      }

      if (
        existing &&
        parsed.status !== 'SUBMITTED' &&
        ([ProposalStatus.SUBMITTED, ProposalStatus.RETURNED_FOR_CHANGES] as ProposalStatus[]).includes(existing.status)
      ) {
        throw new Error('A submitted proposal can only be updated by resubmitting it');
      }

      const nextStatus = parsed.status as ProposalStatus;

      const payload = {
        studentId: parsed.studentId,
        supervisorId: activeAssignment.supervisorId,
        title: parsed.title.trim(),
        abstract: normalizeOptionalText(parsed.abstract),
        objectives: normalizeOptionalText(parsed.objectives),
        methodology: normalizeOptionalText(parsed.methodology),
        keywords: normalizeOptionalText(parsed.keywords),
        status: nextStatus,
        submissionDate:
          nextStatus === ProposalStatus.SUBMITTED ? existing?.submissionDate ?? new Date() : null,
        supervisorRemarks: normalizeOptionalText(parsed.supervisorRemarks),
        attachmentUrl: normalizeOptionalText(parsed.attachmentUrl)
      } satisfies Prisma.ResearchProposalUncheckedCreateInput;

      const proposal = existing
        ? await transaction.researchProposal.update({
            where: { id: existing.id },
            data: payload
          })
        : await transaction.researchProposal.create({ data: payload });

      await transaction.student.update({
        where: { id: student.id },
        data: {
          proposalSubmitted: nextStatus === ProposalStatus.SUBMITTED,
          ...(nextStatus === ProposalStatus.SUBMITTED
            ? { currentStatus: StudentStatus.PROPOSAL_SUBMITTED }
            : {})
        }
      });

      return proposal;
    },
    {
      maxWait: 10000,
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}

export async function removeResearchProposal(id: string) {
  return prisma.$transaction(async (transaction) => {
    const proposal = await transaction.researchProposal.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            preGRCReviews: true,
            grcReviews: true
          }
        }
      }
    });

    if (!proposal) {
      throw new Error('Research proposal was not found');
    }

    if (
      !([ProposalStatus.NOT_STARTED, ProposalStatus.DRAFTING] as ProposalStatus[]).includes(proposal.status) ||
      proposal._count.preGRCReviews > 0 ||
      proposal._count.grcReviews > 0
    ) {
      throw new Error('Only draft proposals without review history can be deleted');
    }

    await transaction.researchProposal.delete({ where: { id } });
    await transaction.student.update({
      where: { id: proposal.studentId },
      data: { proposalSubmitted: false }
    });
  });
}

export async function recordPreGRCReview(input: PreGRCReviewInput) {
  const parsed = preGRCReviewSchema.parse(input);

  return prisma.$transaction(
    async (transaction) => {
      await transaction.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${`proposal:${parsed.proposalId}`}))
      `;

      const proposal = await transaction.researchProposal.findUnique({
        where: { id: parsed.proposalId },
        include: {
          student: true
        }
      });

      if (!proposal) {
        throw new Error('Selected proposal was not found');
      }

      if (!([ProposalStatus.SUBMITTED, ProposalStatus.APPROVED] as ProposalStatus[]).includes(proposal.status)) {
        throw new Error('Pre-GRC review requires a submitted or approved proposal');
      }

      const review = await transaction.preGRCReview.create({
        data: {
          studentId: proposal.studentId,
          proposalId: proposal.id,
          reviewDate: new Date(parsed.reviewDate),
          decision: parsed.decision as PreGRCDecision,
          comments: normalizeOptionalText(parsed.comments),
          requiredChanges: normalizeOptionalText(parsed.requiredChanges),
          attachmentUrl: normalizeOptionalText(parsed.attachmentUrl)
        }
      });

      if (parsed.decision !== 'PENDING') {
        const proposalStatus = {
          APPROVED_FOR_GRC: ProposalStatus.APPROVED,
          RETURNED_FOR_CHANGES: ProposalStatus.RETURNED_FOR_CHANGES,
          REJECTED: ProposalStatus.REJECTED
        }[parsed.decision];

        await transaction.researchProposal.update({
          where: { id: proposal.id },
          data: { status: proposalStatus }
        });

        await transaction.student.update({
          where: { id: proposal.studentId },
          data: {
            currentStatus:
              parsed.decision === 'APPROVED_FOR_GRC'
                ? StudentStatus.PRE_GRC_APPROVED
                : StudentStatus.PROPOSAL_SUBMITTED
          }
        });
      }

      return review;
    },
    {
      maxWait: 10000,
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}

export async function recordGRCReview(input: GRCReviewInput) {
  const parsed = grcReviewSchema.parse(input);

  return prisma.$transaction(
    async (transaction) => {
      await transaction.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${`proposal:${parsed.proposalId}`}))
      `;

      const proposal = await transaction.researchProposal.findUnique({
        where: { id: parsed.proposalId },
        include: {
          supervisor: true,
          preGRCReviews: {
            orderBy: [{ reviewDate: 'desc' }, { createdAt: 'desc' }],
            take: 1
          }
        }
      });

      if (!proposal) {
        throw new Error('Selected proposal was not found');
      }

      const latestPreGRCReview = proposal.preGRCReviews[0] ?? null;

      if (latestPreGRCReview?.decision !== PreGRCDecision.APPROVED_FOR_GRC) {
        throw new Error('GRC review requires an APPROVED_FOR_GRC Pre-GRC decision');
      }

      const committeeMembers = parsed.committeeMembers
        .split(/[\n,]/)
        .map((member) => member.trim())
        .filter(Boolean);

      if (committeeMembers.length === 0) {
        throw new Error('At least one committee member is required');
      }

      const review = await transaction.gRCReview.create({
        data: {
          studentId: proposal.studentId,
          proposalId: proposal.id,
          supervisorId: proposal.supervisorId,
          meetingDate: new Date(parsed.meetingDate),
          committeeMembers,
          decision: parsed.decision as GRCDecision,
          comments: normalizeOptionalText(parsed.comments),
          requiredChanges: normalizeOptionalText(parsed.requiredChanges),
          nextReviewDate: parsed.nextReviewDate ? new Date(parsed.nextReviewDate) : null,
          attachmentUrl: normalizeOptionalText(parsed.attachmentUrl)
        }
      });

      if (parsed.decision !== 'PENDING') {
        const accepted = ['ACCEPTED', 'ACCEPTED_WITH_MINOR_CHANGES'].includes(parsed.decision);
        const nextStatus = accepted
          ? ProposalStatus.APPROVED
          : parsed.decision === 'REJECTED'
            ? ProposalStatus.REJECTED
            : ProposalStatus.RETURNED_FOR_CHANGES;

        await transaction.researchProposal.update({
          where: { id: proposal.id },
          data: { status: nextStatus }
        });

        await transaction.student.update({
          where: { id: proposal.studentId },
          data: {
            currentStatus: accepted
              ? StudentStatus.GRC_APPROVED
              : StudentStatus.PRE_GRC_APPROVED
          }
        });
      }

      return review;
    },
    {
      maxWait: 10000,
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}

export async function saveProgressReview(input: ProgressReviewInput) {
  const parsed = progressReviewSchema.parse(input);

  return prisma.$transaction(
    async (transaction) => {
      await transaction.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${`student:${parsed.studentId}`}))
      `;

      const student = await transaction.student.findUnique({
        where: { id: parsed.studentId },
        include: {
          assignments: {
            where: { isActive: true },
            take: 1,
            include: { supervisor: true }
          },
          researchProposal: true,
          grcReviews: {
            orderBy: [{ meetingDate: 'desc' }, { createdAt: 'desc' }],
            take: 1
          }
        }
      });

      if (!student) {
        throw new Error('Selected student was not found in the database');
      }

      const latestGRCReview = student.grcReviews[0] ?? null;
      const acceptedDecisions = [
        GRCDecision.ACCEPTED,
        GRCDecision.ACCEPTED_WITH_MINOR_CHANGES
      ] as GRCDecision[];

      if (!latestGRCReview || !acceptedDecisions.includes(latestGRCReview.decision)) {
        throw new Error(
          'Progress review requires a latest GRC decision of ACCEPTED or ACCEPTED_WITH_MINOR_CHANGES'
        );
      }

      const activeAssignment = student.assignments[0] ?? null;

      if (!activeAssignment) {
        throw new Error('Student must have an active supervisor assignment for a progress review');
      }

      if (!activeAssignment.supervisor.isActive) {
        throw new Error('The assigned supervisor is inactive and cannot conduct a progress review');
      }

      const existing = parsed.id
        ? await transaction.progressReview.findUnique({ where: { id: parsed.id } })
        : null;

      if (parsed.id && !existing) {
        throw new Error('Progress review was not found');
      }

      if (existing && existing.studentId !== student.id) {
        throw new Error('The selected progress review does not belong to this student');
      }

      if (
        ([
          ProgressReviewStatus.DELAYED,
          ProgressReviewStatus.NEEDS_IMPROVEMENT
        ] as ProgressReviewStatus[]).includes(
          parsed.status as ProgressReviewStatus
        ) &&
        !normalizeOptionalText(parsed.supervisorRemarks)
      ) {
        throw new Error(
          'Supervisor remarks are required for delayed or needs improvement reviews'
        );
      }

      const payload = {
        studentId: student.id,
        proposalId: student.researchProposal?.id ?? null,
        supervisorId: activeAssignment.supervisorId,
        reviewType: parsed.reviewType as ProgressReviewType,
        reviewDate: new Date(parsed.reviewDate),
        progressPercentage: parsed.progressPercentage,
        presentationDone: parsed.presentationDone,
        supervisorRemarks: normalizeOptionalText(parsed.supervisorRemarks),
        studentIssues: normalizeOptionalText(parsed.studentIssues),
        nextDeadline: parsed.nextDeadline ? new Date(parsed.nextDeadline) : null,
        status: parsed.status as ProgressReviewStatus,
        attachmentUrl: normalizeOptionalText(parsed.attachmentUrl)
      } satisfies Prisma.ProgressReviewUncheckedCreateInput;

      const review = existing
        ? await transaction.progressReview.update({
            where: { id: existing.id },
            data: payload
          })
        : await transaction.progressReview.create({ data: payload });

      if (!existing) {
        const previousReviewCount = await transaction.progressReview.count({
          where: {
            studentId: student.id,
            id: { not: review.id }
          }
        });

        if (previousReviewCount === 0) {
          await transaction.student.update({
            where: { id: student.id },
            data: { currentStatus: StudentStatus.THESIS_IN_PROGRESS }
          });
        }
      }

      return review;
    },
    {
      maxWait: 10000,
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable
    }
  );
}

