import { z } from 'zod';

const booleanFromInput = z
  .union([z.boolean(), z.literal('on'), z.literal('true'), z.literal('false'), z.literal('off')])
  .transform((value) => value === true || value === 'on' || value === 'true');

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
  currentStatus: z.enum(['ACTIVE', 'INACTIVE', 'GRADUATED', 'DROPPED']),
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

export type StudentInput = z.infer<typeof studentSchema>;
export type SupervisorInput = z.infer<typeof supervisorSchema>;
export type AssignmentInput = z.infer<typeof assignmentSchema>;
