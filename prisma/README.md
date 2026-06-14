# Prisma Phase 1 Notes

The Prisma schema defines the three Phase 1 models:

- `Student`
- `Supervisor`
- `SupervisorAssignment`

`SupervisorAssignment.endedAt` is retained to record when a historical assignment ended.

PostgreSQL-specific integrity rules that Prisma schema syntax cannot represent are defined in migrations:

- `supervisor_assignments_one_active_student_idx` is a partial unique index that allows many historical assignments but only one active assignment per student.

Supervisor capacity is checked in `assignSupervisorToStudent`. The transaction uses PostgreSQL advisory locks for the selected student and supervisor, then counts active assignments before creating a new assignment. This prevents concurrent requests from exceeding `maxStudentLimit`.
