import { AppShell } from '@/components/layout/app-shell';
import { AssignmentManagement } from '@/components/assignments/assignment-management';
import { getAssignmentOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AssignmentsPage() {
  const overview = await getAssignmentOverview();

  return (
    <AppShell title="Supervisor Assignment" subtitle="Assign eligible students and track assignment history.">
      <AssignmentManagement
        initialStudents={overview.students}
        initialSupervisors={overview.supervisors}
        initialAssignments={overview.assignments}
      />
    </AppShell>
  );
}
