-- Extend the student workflow without changing any existing enum values.
ALTER TYPE "StudentStatus" ADD VALUE IF NOT EXISTS 'PROPOSAL_SUBMITTED';
ALTER TYPE "StudentStatus" ADD VALUE IF NOT EXISTS 'PRE_GRC_APPROVED';
ALTER TYPE "StudentStatus" ADD VALUE IF NOT EXISTS 'GRC_APPROVED';
ALTER TYPE "StudentStatus" ADD VALUE IF NOT EXISTS 'THESIS_IN_PROGRESS';

-- Replace proposal status values while preserving existing proposal rows.
ALTER TYPE "ProposalStatus" RENAME TO "ProposalStatus_old";
CREATE TYPE "ProposalStatus" AS ENUM (
  'NOT_STARTED',
  'DRAFTING',
  'SUBMITTED',
  'RETURNED_FOR_CHANGES',
  'APPROVED',
  'REJECTED'
);
ALTER TABLE "research_proposals" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "research_proposals"
  ALTER COLUMN "status" TYPE "ProposalStatus"
  USING (
    CASE "status"::text
      WHEN 'DRAFT' THEN 'DRAFTING'
      WHEN 'SUBMITTED' THEN 'SUBMITTED'
      WHEN 'PRE_GRC_REVISION_REQUIRED' THEN 'RETURNED_FOR_CHANGES'
      WHEN 'PRE_GRC_CLEARED' THEN 'APPROVED'
      WHEN 'GRC_REVISION_REQUIRED' THEN 'RETURNED_FOR_CHANGES'
      WHEN 'GRC_APPROVED' THEN 'APPROVED'
      WHEN 'GRC_REJECTED' THEN 'REJECTED'
    END
  )::"ProposalStatus";
ALTER TABLE "research_proposals" ALTER COLUMN "status" SET DEFAULT 'NOT_STARTED';
DROP TYPE "ProposalStatus_old";

-- Replace Pre-GRC decision values and retain equivalent historical outcomes.
ALTER TYPE "PreGRCDecision" RENAME TO "PreGRCDecision_old";
CREATE TYPE "PreGRCDecision" AS ENUM (
  'PENDING',
  'APPROVED_FOR_GRC',
  'RETURNED_FOR_CHANGES',
  'REJECTED'
);
ALTER TABLE "pre_grc_reviews"
  ALTER COLUMN "decision" TYPE "PreGRCDecision"
  USING (
    CASE "decision"::text
      WHEN 'REVISION_REQUIRED' THEN 'RETURNED_FOR_CHANGES'
      WHEN 'CLEARED' THEN 'APPROVED_FOR_GRC'
    END
  )::"PreGRCDecision";
ALTER TABLE "pre_grc_reviews" ALTER COLUMN "decision" SET DEFAULT 'PENDING';
DROP TYPE "PreGRCDecision_old";

-- Replace GRC decision values and retain equivalent historical outcomes.
ALTER TYPE "GRCDecision" RENAME TO "GRCDecision_old";
CREATE TYPE "GRCDecision" AS ENUM (
  'PENDING',
  'ACCEPTED',
  'ACCEPTED_WITH_MINOR_CHANGES',
  'ACCEPTED_WITH_MAJOR_CHANGES',
  'REJECTED',
  'RE_PRESENT'
);
ALTER TABLE "grc_reviews"
  ALTER COLUMN "decision" TYPE "GRCDecision"
  USING (
    CASE "decision"::text
      WHEN 'REVISION_REQUIRED' THEN 'ACCEPTED_WITH_MAJOR_CHANGES'
      WHEN 'APPROVED' THEN 'ACCEPTED'
      WHEN 'REJECTED' THEN 'REJECTED'
    END
  )::"GRCDecision";
ALTER TABLE "grc_reviews" ALTER COLUMN "decision" SET DEFAULT 'PENDING';
DROP TYPE "GRCDecision_old";

-- Align proposal fields and preserve useful existing keyword data.
ALTER TABLE "research_proposals" RENAME COLUMN "submittedAt" TO "submissionDate";
ALTER TABLE "research_proposals" RENAME COLUMN "remarks" TO "supervisorRemarks";
ALTER TABLE "research_proposals" ALTER COLUMN "abstract" DROP NOT NULL;
ALTER TABLE "research_proposals"
  ADD COLUMN "supervisorId" TEXT,
  ADD COLUMN "objectives" TEXT,
  ADD COLUMN "methodology" TEXT,
  ADD COLUMN "attachmentUrl" TEXT;

UPDATE "research_proposals" AS proposal
SET "supervisorId" = (
  SELECT assignment."supervisorId"
  FROM "supervisor_assignments" AS assignment
  WHERE assignment."studentId" = proposal."studentId"
  ORDER BY assignment."isActive" DESC, assignment."assignedAt" DESC
  LIMIT 1
);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "research_proposals" WHERE "supervisorId" IS NULL) THEN
    RAISE EXCEPTION 'Cannot backfill research_proposals.supervisorId: proposal without assignment history';
  END IF;
END $$;

ALTER TABLE "research_proposals" ALTER COLUMN "supervisorId" SET NOT NULL;
DROP INDEX IF EXISTS "research_proposals_submittedAt_idx";
CREATE INDEX "research_proposals_supervisorId_idx" ON "research_proposals"("supervisorId");
CREATE INDEX "research_proposals_submissionDate_idx" ON "research_proposals"("submissionDate");
ALTER TABLE "research_proposals"
  ADD CONSTRAINT "research_proposals_supervisorId_fkey"
  FOREIGN KEY ("supervisorId") REFERENCES "supervisors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Add direct student references and review detail fields.
ALTER TABLE "pre_grc_reviews"
  ADD COLUMN "studentId" TEXT,
  ADD COLUMN "requiredChanges" TEXT,
  ADD COLUMN "attachmentUrl" TEXT;
UPDATE "pre_grc_reviews" AS review
SET "studentId" = proposal."studentId"
FROM "research_proposals" AS proposal
WHERE proposal."id" = review."proposalId";
ALTER TABLE "pre_grc_reviews" ALTER COLUMN "studentId" SET NOT NULL;
CREATE INDEX "pre_grc_reviews_studentId_idx" ON "pre_grc_reviews"("studentId");
ALTER TABLE "pre_grc_reviews"
  ADD CONSTRAINT "pre_grc_reviews_studentId_fkey"
  FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "grc_reviews"
  ADD COLUMN "studentId" TEXT,
  ADD COLUMN "supervisorId" TEXT,
  ADD COLUMN "committeeMembers" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "requiredChanges" TEXT,
  ADD COLUMN "nextReviewDate" TIMESTAMP(3),
  ADD COLUMN "attachmentUrl" TEXT;
UPDATE "grc_reviews" AS review
SET
  "studentId" = proposal."studentId",
  "supervisorId" = proposal."supervisorId"
FROM "research_proposals" AS proposal
WHERE proposal."id" = review."proposalId";
ALTER TABLE "grc_reviews" ALTER COLUMN "studentId" SET NOT NULL;
ALTER TABLE "grc_reviews" ALTER COLUMN "supervisorId" SET NOT NULL;
CREATE INDEX "grc_reviews_studentId_idx" ON "grc_reviews"("studentId");
CREATE INDEX "grc_reviews_supervisorId_idx" ON "grc_reviews"("supervisorId");
ALTER TABLE "grc_reviews"
  ADD CONSTRAINT "grc_reviews_studentId_fkey"
  FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "grc_reviews"
  ADD CONSTRAINT "grc_reviews_supervisorId_fkey"
  FOREIGN KEY ("supervisorId") REFERENCES "supervisors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
