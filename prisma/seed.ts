import { PrismaClient, StudentStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  await prisma.progressReview.deleteMany();
  await prisma.gRCReview.deleteMany();
  await prisma.preGRCReview.deleteMany();
  await prisma.researchProposal.deleteMany();
  await prisma.supervisorAssignment.deleteMany();
  await prisma.student.deleteMany();
  await prisma.supervisor.deleteMany();

  const supervisors = await prisma.supervisor.createMany({
    data: [
      {
        fullName: 'Dr. Ahmad Ali',
        designation: 'Professor',
        department: 'Computer Science',
        specialization: 'AI and Machine Learning',
        email: 'ahmad.ali@university.edu',
        phone: '0300-1000001',
        maxStudentLimit: 5,
        isActive: true
      },
      {
        fullName: 'Dr. Sana Khan',
        designation: 'Associate Professor',
        department: 'Computer Science',
        specialization: 'Software Engineering',
        email: 'sana.khan@university.edu',
        phone: '0300-1000002',
        maxStudentLimit: 5,
        isActive: true
      },
      {
        fullName: 'Dr. Imran Hussain',
        designation: 'Assistant Professor',
        department: 'Information Technology',
        specialization: 'Cyber Security',
        email: 'imran.hussain@university.edu',
        phone: '0300-1000003',
        maxStudentLimit: 4,
        isActive: true
      },
      {
        fullName: 'Dr. Fatima Noor',
        designation: 'Associate Professor',
        department: 'Software Engineering',
        specialization: 'Data Engineering',
        email: 'fatima.noor@university.edu',
        phone: '0300-1000004',
        maxStudentLimit: 6,
        isActive: true
      }
    ]
  });

  await prisma.student.createMany({
    data: [
      {
        fullName: 'Ayesha Noor',
        fatherName: 'Muhammad Noor',
        rollNumber: 'MSCS-001',
        registrationNumber: 'REG-2024-001',
        email: 'ayesha.noor@student.edu',
        phone: '0311-2000001',
        program: 'MSCS',
        department: 'Computer Science',
        sessionYear: '2024-2026',
        semester: 1,
        cgpa: 3.62,
        courseworkCompleted: true,
        proposalSubmitted: false,
        currentStatus: StudentStatus.ACTIVE,
        remarks: 'Ready for assignment.'
      },
      {
        fullName: 'Bilal Ahmed',
        fatherName: 'Ahmed Latif',
        rollNumber: 'MSCS-002',
        registrationNumber: 'REG-2024-002',
        email: 'bilal.ahmed@student.edu',
        phone: '0311-2000002',
        program: 'MSCS',
        department: 'Computer Science',
        sessionYear: '2024-2026',
        semester: 1,
        cgpa: 2.84,
        courseworkCompleted: true,
        proposalSubmitted: false,
        currentStatus: StudentStatus.ACTIVE,
        remarks: 'Needs CGPA improvement.'
      },
      {
        fullName: 'Hira Shah',
        fatherName: 'Shah Nawaz',
        rollNumber: 'MSIT-001',
        registrationNumber: 'REG-2024-003',
        email: 'hira.shah@student.edu',
        phone: '0311-2000003',
        program: 'MSIT',
        department: 'Information Technology',
        sessionYear: '2024-2026',
        semester: 2,
        cgpa: 3.14,
        courseworkCompleted: true,
        proposalSubmitted: true,
        currentStatus: StudentStatus.ACTIVE,
        remarks: 'Proposal under review.'
      },
      {
        fullName: 'Usman Tariq',
        fatherName: 'Tariq Mahmood',
        rollNumber: 'MSSE-001',
        registrationNumber: 'REG-2024-004',
        email: 'usman.tariq@student.edu',
        phone: '0311-2000004',
        program: 'MSSE',
        department: 'Software Engineering',
        sessionYear: '2024-2026',
        semester: 2,
        cgpa: 3.91,
        courseworkCompleted: true,
        proposalSubmitted: true,
        currentStatus: StudentStatus.ACTIVE,
        remarks: 'Eligible for assignment.'
      },
      {
        fullName: 'Mariam Iqbal',
        fatherName: 'Iqbal Hussain',
        rollNumber: 'MSCS-003',
        registrationNumber: 'REG-2024-005',
        email: 'mariam.iqbal@student.edu',
        phone: '0311-2000005',
        program: 'MSCS',
        department: 'Computer Science',
        sessionYear: '2024-2026',
        semester: 1,
        cgpa: 3.01,
        courseworkCompleted: false,
        proposalSubmitted: false,
        currentStatus: StudentStatus.INACTIVE,
        remarks: 'Waiting for coursework completion.'
      }
    ]
  });

  const eligibleStudents = await prisma.student.findMany({ where: { cgpa: { gte: 3 } } });
  const firstSupervisor = await prisma.supervisor.findFirst();

  if (firstSupervisor && eligibleStudents[0]) {
    await prisma.supervisorAssignment.create({
      data: {
        studentId: eligibleStudents[0].id,
        supervisorId: firstSupervisor.id,
        isActive: true,
        remarks: 'Seed assignment for demo.'
      }
    });

    await prisma.researchProposal.create({
      data: {
        studentId: eligibleStudents[0].id,
        supervisorId: firstSupervisor.id,
        title: 'AI-Assisted Academic Progress Monitoring',
        abstract:
          'This research investigates an explainable analytics framework for monitoring graduate academic progress and identifying timely supervisory interventions.',
        objectives: 'Identify at-risk research students and support timely supervisory intervention.',
        methodology: 'Mixed-method evaluation using academic progress data and supervisor feedback.',
        keywords: 'academic analytics, explainable AI, graduate research',
        status: 'SUBMITTED',
        submissionDate: new Date(),
        supervisorRemarks: 'Seed proposal ready for Pre-GRC review.'
      }
    });

    await prisma.student.update({
      where: { id: eligibleStudents[0].id },
      data: {
        proposalSubmitted: true,
        currentStatus: StudentStatus.PROPOSAL_SUBMITTED
      }
    });
  }

  void supervisors;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
