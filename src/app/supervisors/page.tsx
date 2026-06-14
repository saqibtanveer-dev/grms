import { AppShell } from '@/components/layout/app-shell';
import { SupervisorManagement } from '@/components/supervisors/supervisor-management';
import { getSupervisorsOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function SupervisorsPage() {
  const supervisors = await getSupervisorsOverview();

  return (
    <AppShell title="Supervisor Management" subtitle="Manage supervisor profiles and their student load.">
      <SupervisorManagement initialSupervisors={supervisors} />
    </AppShell>
  );
}
