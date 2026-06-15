import { z } from 'zod';

const booleanFromInput = z
  .union([z.boolean(), z.literal('on'), z.literal('true'), z.literal('false'), z.literal('off')])
  .transform((value) => value === true || value === 'on' || value === 'true');

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();
const optionalUrl = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((value) => !value || z.string().url().safeParse(value).success, 'Enter a valid attachment URL');
const requiredDate = (message: string) =>
  z.string().min(1, message).refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date');
const optionalDate = z
  .string()
  .optional()
  .nullable()
  .refine((value) => !value || !Number.isNaN(Date.parse(value)), 'Enter a valid date');

export const studentStatusSchema = z.enum([
  'ACTIVE',
  'INACTIVE',
  'PROPOSAL_SUBMITTED',
  'PRE_GRC_APPROVED',
  'GRC_APPROVED',
  'THESIS_IN_PROGRESS',
  'GRADUATED',
  'DROPPED'
]);

export const studentSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().min(2, 'Full name is required'),
  fatherName: z.string().min(2, 'Father name is required'),
  rollNumber: z.string().min(2, 'Roll number is required'),
  registrationNumber: z.string().min(2, 'Registration number is required'),
  email: z.string().email('Enter a valid student email'),
  phone: z.string().min(7, 'Phone number is required'),
  program: z.string().min(2, 'Program is required'),
  department: z.string().min(2, 'Department is required'),
  sessionYear: z.string().min(4, 'Session year is required'),
  semester: z.coerce.number().int().min(1).max(8),
  cgpa: z.coerce.number().min(0).max(4),
  courseworkCompleted: booleanFromInput,
  proposalSubmitted: booleanFromInput,
  currentStatus: studentStatusSchema,
  remarks: z.string().optional().nullable()
});

export const supervisorSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().min(2, 'Full name is required'),
  designation: z.string().min(2, 'Designation is required'),
  department: z.string().min(2, 'Department is required'),
  specialization: z.string().min(2, 'Specialization is required'),
  email: z.string().email('Enter a valid supervisor email'),
  phone: z.string().min(7, 'Phone number is required'),
  maxStudentLimit: z.coerce.number().int().min(1).max(50).default(5),
  isActive: booleanFromInput
});

export const assignmentSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Select a student from the database list'),
    supervisorId: z.string().trim().min(1, 'Select a supervisor from the database list'),
    remarks: z.string().optional().nullable()
  })
  .strict('Only student, supervisor, and remarks fields are allowed');

export const proposalSchema = z
  .object({
    id: z.string().optional(),
    studentId: z.string().trim().min(1, 'Select a student from the database list'),
    title: z.string().trim().min(5, 'Proposal title must be at least 5 characters').max(250),
    abstract: optionalText(5000),
    objectives: optionalText(5000),
    methodology: optionalText(5000),
    keywords: optionalText(500),
    status: z.enum(['NOT_STARTED', 'DRAFTING', 'SUBMITTED']),
    supervisorRemarks: optionalText(3000),
    attachmentUrl: optionalUrl
  })
  .strict('Only proposal fields are allowed');

export const preGRCReviewSchema = z
  .object({
    proposalId: z.string().trim().min(1, 'Select a submitted or approved proposal'),
    reviewDate: requiredDate('Review date is required'),
    comments: optionalText(3000),
    requiredChanges: optionalText(3000),
    decision: z.enum(['PENDING', 'APPROVED_FOR_GRC', 'RETURNED_FOR_CHANGES', 'REJECTED']),
    attachmentUrl: optionalUrl
  })
  .strict('Only Pre-GRC review fields are allowed');

export const grcReviewSchema = z
  .object({
    proposalId: z.string().trim().min(1, 'Select a Pre-GRC approved proposal'),
    meetingDate: requiredDate('Meeting date is required'),
    committeeMembers: z.string().trim().min(2, 'Enter at least one committee member').max(2000),
    decision: z.enum([
      'PENDING',
      'ACCEPTED',
      'ACCEPTED_WITH_MINOR_CHANGES',
      'ACCEPTED_WITH_MAJOR_CHANGES',
      'REJECTED',
      'RE_PRESENT'
    ]),
    comments: optionalText(3000),
    requiredChanges: optionalText(3000),
    nextReviewDate: optionalDate,
    attachmentUrl: optionalUrl
  })
  .strict('Only GRC review fields are allowed');

export const progressReviewSchema = z
  .object({
    id: z.string().optional(),
    studentId: z.string().trim().min(1, 'Select an eligible student'),
    reviewType: z.enum(['THREE_MONTH', 'SIX_MONTH', 'NINE_MONTH', 'CUSTOM']),
    reviewDate: requiredDate('Review date is required'),
    progressPercentage: z.coerce
      .number()
      .int('Progress percentage must be a whole number')
      .min(0, 'Progress percentage cannot be below 0')
      .max(100, 'Progress percentage cannot exceed 100'),
    presentationDone: booleanFromInput,
    supervisorRemarks: optionalText(3000),
    studentIssues: optionalText(3000),
    nextDeadline: optionalDate,
    status: z.enum(['PENDING', 'SATISFACTORY', 'NEEDS_IMPROVEMENT', 'DELAYED']),
    attachmentUrl: optionalUrl
  })
  .strict('Only progress review fields are allowed')
  .superRefine((value, context) => {
    if (
      ['DELAYED', 'NEEDS_IMPROVEMENT'].includes(value.status) &&
      !value.supervisorRemarks?.trim()
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['supervisorRemarks'],
        message: 'Supervisor remarks are required for delayed or needs improvement reviews'
      });
    }
  });

export type StudentInput = z.infer<typeof studentSchema>;
export type SupervisorInput = z.infer<typeof supervisorSchema>;
export type AssignmentInput = z.infer<typeof assignmentSchema>;
export type ProposalInput = z.infer<typeof proposalSchema>;
export type PreGRCReviewInput = z.infer<typeof preGRCReviewSchema>;
export type GRCReviewInput = z.infer<typeof grcReviewSchema>;
export type ProgressReviewInput = z.infer<typeof progressReviewSchema>;
export type StudentStatusValue = z.infer<typeof studentStatusSchema>;
export type ProposalStatusValue =
  | 'NOT_STARTED'
  | 'DRAFTING'
  | 'SUBMITTED'
  | 'RETURNED_FOR_CHANGES'
  | 'APPROVED'
  | 'REJECTED';
export type PreGRCDecisionValue =
  | 'PENDING'
  | 'APPROVED_FOR_GRC'
  | 'RETURNED_FOR_CHANGES'
  | 'REJECTED';
export type GRCDecisionValue =
  | 'PENDING'
  | 'ACCEPTED'
  | 'ACCEPTED_WITH_MINOR_CHANGES'
  | 'ACCEPTED_WITH_MAJOR_CHANGES'
  | 'REJECTED'
  | 'RE_PRESENT';
export type ProgressReviewTypeValue = 'THREE_MONTH' | 'SIX_MONTH' | 'NINE_MONTH' | 'CUSTOM';
export type ProgressReviewStatusValue = 'PENDING' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT' | 'DELAYED';
