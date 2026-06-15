-- CreateEnum
CREATE TYPE "ProgressReviewType" AS ENUM ('THREE_MONTH', 'SIX_MONTH', 'NINE_MONTH', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ProgressReviewStatus" AS ENUM ('PENDING', 'SATISFACTORY', 'NEEDS_IMPROVEMENT', 'DELAYED');

-- CreateTable
CREATE TABLE "progress_reviews" (
  "id" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "proposalId" TEXT,
  "supervisorId" TEXT NOT NULL,
  "reviewType" "ProgressReviewType" NOT NULL,
  "reviewDate" TIMESTAMP(3) NOT NULL,
  "progressPercentage" INTEGER NOT NULL,
  "presentationDone" BOOLEAN NOT NULL DEFAULT false,
  "supervisorRemarks" TEXT,
  "studentIssues" TEXT,
  "nextDeadline" TIMESTAMP(3),
  "status" "ProgressReviewStatus" NOT NULL DEFAULT 'PENDING',
  "attachmentUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "progress_reviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "progress_reviews_progressPercentage_check"
    CHECK ("progressPercentage" >= 0 AND "progressPercentage" <= 100)
);

-- CreateIndex
CREATE INDEX "progress_reviews_studentId_reviewDate_idx" ON "progress_reviews"("studentId", "reviewDate");
CREATE INDEX "progress_reviews_proposalId_idx" ON "progress_reviews"("proposalId");
CREATE INDEX "progress_reviews_supervisorId_idx" ON "progress_reviews"("supervisorId");
CREATE INDEX "progress_reviews_reviewType_idx" ON "progress_reviews"("reviewType");
CREATE INDEX "progress_reviews_status_idx" ON "progress_reviews"("status");

-- AddForeignKey
ALTER TABLE "progress_reviews"
  ADD CONSTRAINT "progress_reviews_studentId_fkey"
  FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "progress_reviews"
  ADD CONSTRAINT "progress_reviews_proposalId_fkey"
  FOREIGN KEY ("proposalId") REFERENCES "research_proposals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "progress_reviews"
  ADD CONSTRAINT "progress_reviews_supervisorId_fkey"
  FOREIGN KEY ("supervisorId") REFERENCES "supervisors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
