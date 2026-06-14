export type StudentStatusValue = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'DROPPED';

export interface StudentViewModel {
  id: string;
  fullName: string;
  fatherName: string;
  rollNumber: string;
  registrationNumber: string;
  email: string;
  phone: string;
  program: string;
  department: string;
  sessionYear: string;
  semester: number;
  cgpa: number;
  courseworkCompleted: boolean;
  proposalSubmitted: boolean;
  currentStatus: StudentStatusValue;
  remarks: string | null;
  isEligible: boolean;
  assignedSupervisorName: string | null;
  activeAssignment: {
    id: string;
    supervisorId: string;
    supervisor?: {
      fullName: string;
    };
  } | null;
}

export interface SupervisorViewModel {
  id: string;
  fullName: string;
  designation: string;
  department: string;
  specialization: string;
  email: string;
  phone: string;
  maxStudentLimit: number;
  isActive: boolean;
  activeStudentCount: number;
  loadLabel: string;
  optionLabel: string;
  isFull: boolean;
}

export interface AssignmentViewModel {
  id: string;
  studentId: string;
  supervisorId: string;
  assignedAt: string | Date;
  endedAt: string | Date | null;
  isActive: boolean;
  remarks: string | null;
  student: {
    id: string;
    fullName: string;
    rollNumber: string;
    cgpa: number;
    currentStatus: StudentStatusValue;
  };
  supervisor: {
    id: string;
    fullName: string;
    designation: string;
    maxStudentLimit: number;
  };
}

export interface DashboardSummaryViewModel {
  totalStudents: number;
  totalSupervisors: number;
  activeAssignments: number;
  eligibleStudents: number;
}
