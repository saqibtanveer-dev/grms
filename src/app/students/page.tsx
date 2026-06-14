import { AppShell } from '@/components/layout/app-shell';
import { StudentManagement } from '@/components/students/student-management';
import { getStudentsOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function StudentsPage() {
  const students = await getStudentsOverview();

  return (
    <AppShell title="Student Management" subtitle="Create, edit, search, and monitor research students.">
      <StudentManagement initialStudents={students} />
    </AppShell>
  );
}
