import type {
  GRCDecisionValue,
  PreGRCDecisionValue,
  ProposalStatusValue,
  ProgressReviewStatusValue,
  ProgressReviewTypeValue,
  StudentStatusValue
} from './validation';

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
  totalProposals: number;
  preGRCCleared: number;
  grcApproved: number;
  totalProgressReviews: number;
  thesisInProgressStudents: number;
  delayedStudents: number;
  pendingProgressReviews: number;
}

export interface ProposalViewModel {
  id: string;
  studentId: string;
  supervisorId: string;
  title: string;
  abstract: string | null;
  objectives: string | null;
  methodology: string | null;
  keywords: string | null;
  status: ProposalStatusValue;
  submissionDate: string | Date | null;
  supervisorRemarks: string | null;
  attachmentUrl: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  student: {
    id: string;
    fullName: string;
    rollNumber: string;
    cgpa: number;
    department: string;
    proposalSubmitted: boolean;
    assignments: Array<{
      supervisor: {
        fullName: string;
      };
    }>;
  };
  supervisor: {
    id: string;
    fullName: string;
  };
  preGRCReviews: PreGRCReviewViewModel[];
  grcReviews: GRCReviewViewModel[];
}

export interface ProposalStudentOption {
  id: string;
  fullName: string;
  rollNumber: string;
  cgpa: number;
  supervisorName: string;
}

export interface PreGRCReviewViewModel {
  id: string;
  studentId: string;
  proposalId: string;
  reviewDate: string | Date;
  decision: PreGRCDecisionValue;
  comments: string | null;
  requiredChanges: string | null;
  attachmentUrl: string | null;
  createdAt: string | Date;
}

export interface GRCReviewViewModel {
  id: string;
  studentId: string;
  proposalId: string;
  supervisorId: string;
  meetingDate: string | Date;
  committeeMembers: string[];
  decision: GRCDecisionValue;
  comments: string | null;
  requiredChanges: string | null;
  nextReviewDate: string | Date | null;
  attachmentUrl: string | null;
  createdAt: string | Date;
}

export interface ProgressReviewStudentOption {
  id: string;
  fullName: string;
  rollNumber: string;
  supervisorName: string;
  proposalTitle: string | null;
}

export interface ProgressReviewViewModel {
  id: string;
  studentId: string;
  proposalId: string | null;
  supervisorId: string;
  reviewType: ProgressReviewTypeValue;
  reviewDate: string | Date;
  progressPercentage: number;
  presentationDone: boolean;
  supervisorRemarks: string | null;
  studentIssues: string | null;
  nextDeadline: string | Date | null;
  status: ProgressReviewStatusValue;
  attachmentUrl: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  student: {
    id: string;
    fullName: string;
    rollNumber: string;
    currentStatus: StudentStatusValue;
  };
  proposal: {
    id: string;
    title: string;
  } | null;
  supervisor: {
    id: string;
    fullName: string;
  };
}
