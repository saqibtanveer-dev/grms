import { prisma } from './prisma';
import { countActiveAssignments, getSupervisorLoad, getSupervisorOptionLabel, isStudentEligible } from './domain';

export async function getDashboardSummary() {
  const [totalStudents, totalSupervisors, activeAssignments, eligibleStudents] = await Promise.all([
    prisma.student.count(),
    prisma.supervisor.count(),
    prisma.supervisorAssignment.count({ where: { isActive: true } }),
    prisma.student.count({
      where: {
        cgpa: { gte: 3 }
      }
    })
  ]);

  return {
    totalStudents,
    totalSupervisors,
    activeAssignments,
    eligibleStudents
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
