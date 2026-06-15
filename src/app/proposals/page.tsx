import { AppShell } from '@/components/layout/app-shell';
import { ProposalManagement } from '@/components/proposals/proposal-management';
import { getProposalOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function ProposalsPage() {
  const overview = await getProposalOverview();

  return (
    <AppShell title="Research Proposals" subtitle="Draft, submit, and track student research proposals.">
      <ProposalManagement initialProposals={overview.proposals} initialStudents={overview.students} />
    </AppShell>
  );
}
