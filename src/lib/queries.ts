import { prisma } from './prisma';
import { countActiveAssignments, getSupervisorLoad, getSupervisorOptionLabel, isStudentEligible } from './domain';

export async function getDashboardSummary() {
  const [
    totalStudents,
    totalSupervisors,
    activeAssignments,
    eligibleStudents,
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
    prisma.supervisorAssignment.count({ where: { isActive: true } }),
    prisma.student.count({
      where: {
        cgpa: { gte: 3 }
      }
    }),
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

  return {
    totalStudents,
    totalSupervisors,
    activeAssignments,
    eligibleStudents,
    totalProposals,
    preGRCCleared,
    grcApproved,
    totalProgressReviews,
    thesisInProgressStudents,
    delayedStudents: delayedStudentRows.length,
    pendingProgressReviews
  };
}

export async function getStudentsOverview() {
  const students = await prisma.student.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      assignments: {
        where: { isActive: true },
        include: {
          supervisor: true
        }
      }
    }
  });

  return students.map((student) => {
    const activeAssignment = student.assignments[0] ?? null;

    return {
      ...student,
      isEligible: isStudentEligible(student),
      activeAssignment,
      assignedSupervisorName: activeAssignment?.supervisor.fullName ?? null
    };
  });
}

export async function getSupervisorsOverview() {
  const supervisors = await prisma.supervisor.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      assignments: {
        where: { isActive: true },
        include: {
          student: true
        }
      }
    }
  });

  return supervisors.map((supervisor) => {
    const activeStudentCount = countActiveAssignments(supervisor.assignments);

    return {
      ...supervisor,
      activeStudentCount,
      loadLabel: getSupervisorLoad(supervisor, activeStudentCount),
      optionLabel: getSupervisorOptionLabel(supervisor, activeStudentCount),
      isFull: activeStudentCount >= supervisor.maxStudentLimit
    };
  });
}

export async function getAssignmentOverview() {
  const [students, supervisors, assignments] = await Promise.all([
    prisma.student.findMany({
      orderBy: { fullName: 'asc' },
      include: {
        assignments: {
          where: { isActive: true },
          include: { supervisor: true }
        }
      }
    }),
    prisma.supervisor.findMany({
      orderBy: { fullName: 'asc' },
      include: {
        assignments: {
          where: { isActive: true }
        }
      }
    }),
    prisma.supervisorAssignment.findMany({
      orderBy: { assignedAt: 'desc' },
      include: {
        student: true,
        supervisor: true
      }
    })
  ]);

  return {
    students: students.map((student) => {
      const activeAssignment = student.assignments[0] ?? null;

      return {
        ...student,
        isEligible: isStudentEligible(student),
        activeAssignment,
        assignedSupervisorName: activeAssignment?.supervisor.fullName ?? null
      };
    }),
    supervisors: supervisors.map((supervisor) => {
      const activeStudentCount = countActiveAssignments(supervisor.assignments);

      return {
        ...supervisor,
        activeStudentCount,
        loadLabel: getSupervisorLoad(supervisor, activeStudentCount),
        optionLabel: getSupervisorOptionLabel(supervisor, activeStudentCount),
        isFull: activeStudentCount >= supervisor.maxStudentLimit
      };
    }),
    assignments
  };
}

const proposalInclude = {
  student: {
    include: {
      assignments: {
        where: { isActive: true },
        take: 1,
        include: {
          supervisor: true
        }
      }
    }
  },
  supervisor: true,
  preGRCReviews: {
    orderBy: [
      { reviewDate: 'desc' as const },
      { createdAt: 'desc' as const }
    ]
  },
  grcReviews: {
    orderBy: [
      { meetingDate: 'desc' as const },
      { createdAt: 'desc' as const }
    ]
  }
};

export async function getProposalOverview() {
  const [proposals, students] = await Promise.all([
    prisma.researchProposal.findMany({
      orderBy: { updatedAt: 'desc' },
      include: proposalInclude
    }),
    prisma.student.findMany({
      where: {
        cgpa: { gte: 3 },
        currentStatus: 'ACTIVE',
        researchProposal: null,
        assignments: {
          some: { isActive: true }
        }
      },
      orderBy: { fullName: 'asc' },
      include: {
        assignments: {
          where: { isActive: true },
          take: 1,
          include: { supervisor: true }
        }
      }
    })
  ]);

  return {
    proposals,
    students: students.map((student) => ({
      id: student.id,
      fullName: student.fullName,
      rollNumber: student.rollNumber,
      cgpa: student.cgpa,
      supervisorName: student.assignments[0]?.supervisor.fullName ?? 'Unassigned'
    }))
  };
}

export async function getPreGRCOverview() {
  const proposals = await prisma.researchProposal.findMany({
    where: {
      status: {
        in: ['SUBMITTED', 'RETURNED_FOR_CHANGES', 'APPROVED', 'REJECTED']
      }
    },
    orderBy: { updatedAt: 'desc' },
    include: proposalInclude
  });

  return { proposals };
}

export async function getGRCOverview() {
  const proposals = await prisma.researchProposal.findMany({
    where: {
      OR: [
        { preGRCReviews: { some: { decision: 'APPROVED_FOR_GRC' } } },
        { grcReviews: { some: {} } }
      ]
    },
    orderBy: { updatedAt: 'desc' },
    include: proposalInclude
  });

  return { proposals };
}

export async function getProgressReviewOverview() {
  const [reviews, candidates] = await Promise.all([
    prisma.progressReview.findMany({
      orderBy: [{ reviewDate: 'desc' }, { createdAt: 'desc' }],
      include: {
        student: true,
        proposal: true,
        supervisor: true
      }
    }),
    prisma.student.findMany({
      where: {
        assignments: { some: { isActive: true } },
        grcReviews: {
          some: {
            decision: { in: ['ACCEPTED', 'ACCEPTED_WITH_MINOR_CHANGES'] }
          }
        }
      },
      orderBy: { fullName: 'asc' },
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
    })
  ]);

  const acceptedDecisions = ['ACCEPTED', 'ACCEPTED_WITH_MINOR_CHANGES'];
  const students = candidates
    .filter((student) => {
      const latestGRCReview = student.grcReviews[0];
      const activeSupervisor = student.assignments[0]?.supervisor;

      return (
        latestGRCReview &&
        acceptedDecisions.includes(latestGRCReview.decision) &&
        activeSupervisor?.isActive
      );
    })
    .map((student) => ({
      id: student.id,
      fullName: student.fullName,
      rollNumber: student.rollNumber,
      supervisorName: student.assignments[0]?.supervisor.fullName ?? '',
      proposalTitle: student.researchProposal?.title ?? null
    }));

  return { reviews, students };
}
