import { describe, expect, it } from 'vitest';
import { progressReviewSchema } from '@/lib/validation';

const validReview = {
  studentId: 'student-1',
  reviewType: 'THREE_MONTH' as const,
  reviewDate: '2026-06-14',
  progressPercentage: 35,
  presentationDone: true,
  supervisorRemarks: '',
  studentIssues: '',
  nextDeadline: '',
  status: 'SATISFACTORY' as const,
  attachmentUrl: ''
};

describe('Phase 3 progress review validation', () => {
  it('rejects progress percentages outside 0 to 100', () => {
    expect(progressReviewSchema.safeParse({ ...validReview, progressPercentage: -1 }).success).toBe(false);
    expect(progressReviewSchema.safeParse({ ...validReview, progressPercentage: 101 }).success).toBe(false);
    expect(progressReviewSchema.safeParse({ ...validReview, progressPercentage: 100 }).success).toBe(true);
  });

  it('requires supervisor remarks for delayed and needs improvement statuses', () => {
    expect(
      progressReviewSchema.safeParse({
        ...validReview,
        status: 'DELAYED',
        supervisorRemarks: ''
      }).success
    ).toBe(false);
    expect(
      progressReviewSchema.safeParse({
        ...validReview,
        status: 'NEEDS_IMPROVEMENT',
        supervisorRemarks: ''
      }).success
    ).toBe(false);
    expect(
      progressReviewSchema.safeParse({
        ...validReview,
        status: 'DELAYED',
        supervisorRemarks: 'Research milestones are behind schedule.'
      }).success
    ).toBe(true);
  });
});
