CREATE TYPE "StudentStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'GRADUATED', 'DROPPED');

CREATE TABLE "students" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "fatherName" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "registrationNumber" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "program" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "sessionYear" TEXT NOT NULL,
    "semester" INTEGER NOT NULL,
    "cgpa" DOUBLE PRECISION NOT NULL,
    "courseworkCompleted" BOOLEAN NOT NULL DEFAULT false,
    "proposalSubmitted" BOOLEAN NOT NULL DEFAULT false,
    "currentStatus" "StudentStatus" NOT NULL DEFAULT 'ACTIVE',
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "supervisors" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "specialization" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "maxStudentLimit" INTEGER NOT NULL DEFAULT 5,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "supervisors_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "supervisor_assignments" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "supervisorId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "supervisor_assignments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "students_rollNumber_key" ON "students"("rollNumber");
CREATE UNIQUE INDEX "students_registrationNumber_key" ON "students"("registrationNumber");
CREATE UNIQUE INDEX "students_email_key" ON "students"("email");
CREATE INDEX "students_department_idx" ON "students"("department");
CREATE INDEX "students_currentStatus_idx" ON "students"("currentStatus");
CREATE UNIQUE INDEX "supervisors_email_key" ON "supervisors"("email");
CREATE INDEX "supervisors_department_idx" ON "supervisors"("department");
CREATE INDEX "supervisors_isActive_idx" ON "supervisors"("isActive");
CREATE INDEX "supervisor_assignments_studentId_isActive_idx" ON "supervisor_assignments"("studentId", "isActive");
CREATE INDEX "supervisor_assignments_supervisorId_isActive_idx" ON "supervisor_assignments"("supervisorId", "isActive");
CREATE INDEX "supervisor_assignments_assignedAt_idx" ON "supervisor_assignments"("assignedAt");
CREATE UNIQUE INDEX "supervisor_assignments_one_active_student_idx"
ON "supervisor_assignments"("studentId")
WHERE "isActive" = true;

ALTER TABLE "supervisor_assignments"
ADD CONSTRAINT "supervisor_assignments_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "students"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "supervisor_assignments"
ADD CONSTRAINT "supervisor_assignments_supervisorId_fkey"
FOREIGN KEY ("supervisorId") REFERENCES "supervisors"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
