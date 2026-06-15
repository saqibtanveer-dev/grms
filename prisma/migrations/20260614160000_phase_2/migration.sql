-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM (
  'DRAFT',
  'SUBMITTED',
  'PRE_GRC_REVISION_REQUIRED',
  'PRE_GRC_CLEARED',
  'GRC_REVISION_REQUIRED',
  'GRC_APPROVED',
  'GRC_REJECTED'
);

-- CreateEnum
CREATE TYPE "PreGRCDecision" AS ENUM ('REVISION_REQUIRED', 'CLEARED');

-- CreateEnum
CREATE TYPE "GRCDecision" AS ENUM ('REVISION_REQUIRED', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "research_proposals" (
  "id" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "abstract" TEXT NOT NULL,
  "keywords" TEXT,
  "status" "ProposalStatus" NOT NULL DEFAULT 'DRAFT',
  "submittedAt" TIMESTAMP(3),
  "remarks" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "research_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_grc_reviews" (
  "id" TEXT NOT NULL,
  "proposalId" TEXT NOT NULL,
  "reviewDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "decision" "PreGRCDecision" NOT NULL,
  "comments" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "pre_grc_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grc_reviews" (
  "id" TEXT NOT NULL,
  "proposalId" TEXT NOT NULL,
  "meetingDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "decision" "GRCDecision" NOT NULL,
  "comments" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "grc_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "research_proposals_studentId_key" ON "research_proposals"("studentId");
CREATE INDEX "research_proposals_status_idx" ON "research_proposals"("status");
CREATE INDEX "research_proposals_submittedAt_idx" ON "research_proposals"("submittedAt");
CREATE INDEX "pre_grc_reviews_proposalId_reviewDate_idx" ON "pre_grc_reviews"("proposalId", "reviewDate");
CREATE INDEX "pre_grc_reviews_decision_idx" ON "pre_grc_reviews"("decision");
CREATE INDEX "grc_reviews_proposalId_meetingDate_idx" ON "grc_reviews"("proposalId", "meetingDate");
CREATE INDEX "grc_reviews_decision_idx" ON "grc_reviews"("decision");

-- AddForeignKey
ALTER TABLE "research_proposals"
  ADD CONSTRAINT "research_proposals_studentId_fkey"
  FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pre_grc_reviews"
  ADD CONSTRAINT "pre_grc_reviews_proposalId_fkey"
  FOREIGN KEY ("proposalId") REFERENCES "research_proposals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "grc_reviews"
  ADD CONSTRAINT "grc_reviews_proposalId_fkey"
  FOREIGN KEY ("proposalId") REFERENCES "research_proposals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
