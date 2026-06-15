import { AppShell } from '@/components/layout/app-shell';
import { GRCManagement } from '@/components/reviews/grc-management';
import { getGRCOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function GRCPage() {
  const overview = await getGRCOverview();

  return (
    <AppShell title="GRC Review" subtitle="Record committee decisions and preserve the complete review history.">
      <GRCManagement initialProposals={overview.proposals} />
    </AppShell>
  );
}
