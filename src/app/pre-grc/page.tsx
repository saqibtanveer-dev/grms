import { AppShell } from '@/components/layout/app-shell';
import { PreGRCManagement } from '@/components/reviews/pre-grc-management';
import { getPreGRCOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function PreGRCPage() {
  const overview = await getPreGRCOverview();

  return (
    <AppShell title="Pre-GRC Review" subtitle="Review submitted proposals before the formal GRC meeting.">
      <PreGRCManagement initialProposals={overview.proposals} />
    </AppShell>
  );
}
