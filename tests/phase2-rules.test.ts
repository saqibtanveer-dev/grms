import { describe, expect, it } from 'vitest';
import { grcReviewSchema, preGRCReviewSchema, proposalSchema } from '@/lib/validation';

describe('Phase 2 validation', () => {
  it('requires proposals to reference a database student while allowing optional research details', () => {
    expect(
      proposalSchema.safeParse({
        studentId: '',
        title: 'Research title',
        abstract: '',
        status: 'SUBMITTED'
      }).success
    ).toBe(false);

    expect(
      proposalSchema.safeParse({
        studentId: 'student-1',
        title: 'Research title',
        abstract: '',
        objectives: '',
        methodology: '',
        keywords: '',
        status: 'SUBMITTED',
        supervisorRemarks: '',
        attachmentUrl: ''
      }).success
    ).toBe(true);
  });

  it('accepts only supported Pre-GRC and GRC decisions', () => {
    expect(
      preGRCReviewSchema.safeParse({
        proposalId: 'proposal-1',
        reviewDate: '2026-06-14',
        decision: 'APPROVED_FOR_GRC',
        comments: 'Proposal is ready for GRC review.'
      }).success
    ).toBe(true);

    expect(
      grcReviewSchema.safeParse({
        proposalId: 'proposal-1',
        meetingDate: '2026-06-14',
        committeeMembers: 'Dr. Test Member',
        decision: 'APPROVED',
        comments: 'Unsupported decision value.'
      }).success
    ).toBe(false);
  });
});
