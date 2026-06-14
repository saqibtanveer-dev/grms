Now start Phase 1 of the Graduate Research Management System.

Build only the MVP core system first.

Phase 1 Requirements:

Tech:

* Next.js App Router
* TypeScript
* Tailwind CSS
* shadcn/ui
* Prisma
* PostgreSQL
* React Hook Form
* Zod

Build:

1. Professional admin dashboard layout
2. Sidebar navigation
3. Top header
4. Dashboard cards
5. Student Management CRUD
6. Supervisor Management CRUD
7. Supervisor Assignment module
8. Eligibility validation based on CGPA
9. Supervisor max student limit validation

Student Form Fields:

* fullName
* fatherName
* rollNumber
* registrationNumber
* email
* phone
* program
* department
* sessionYear
* semester
* cgpa
* courseworkCompleted
* proposalSubmitted
* currentStatus
* remarks

Supervisor Form Fields:

* fullName
* designation
* department
* specialization
* email
* phone
* maxStudentLimit default 5
* isActive

Supervisor Assignment Rules:

* Only eligible students can be assigned.
* Student is eligible only if CGPA >= 3.0.
* Supervisor must be selected from dropdown.
* Do not allow manual typing of supervisor name.
* Do not allow assignment if supervisor already has 5 active students or has reached maxStudentLimit.
* Show supervisor load in dropdown like:
  Dr. Ahmad — 3/5
  Dr. Sana — Full 5/5
* Store assignment date.
* Keep assignment history.
* One student can have only one active supervisor at a time.

UI:

* Use shadcn Card, Button, Input, Select, Table, Dialog, Badge, Form, Toast
* Use clean and simple admin design
* Add search and filter for students and supervisors
* Use status badges for eligible, not eligible, assigned, unassigned
* Make design responsive

Code Instructions:

* First create Prisma schema.
* Then create seed data for supervisors and sample students.
* Then create pages and components.
* Then create forms with validation.
* Then implement assignment logic.
* Then test important cases:

  1. CGPA below 3 student cannot be assigned.
  2. Supervisor with 5 students cannot receive another student.
  3. Student cannot have two active supervisors.
  4. Supervisor selection must come from database list.

Do not build GRC, QEC, ASRB yet. Only create sidebar links as disabled or coming soon.
Keep code clean, professional, and understandable for a junior developer.
