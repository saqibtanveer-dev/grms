import { Badge } from '@/components/ui/badge';

export function EligibilityBadge({ isEligible }: { isEligible: boolean }) {
  return <Badge variant={isEligible ? 'success' : 'warning'}>{isEligible ? 'Eligible' : 'Not eligible'}</Badge>;
}

export function AssignmentBadge({ isActive }: { isActive: boolean }) {
  return <Badge variant={isActive ? 'success' : 'muted'}>{isActive ? 'Active' : 'History'}</Badge>;
}

export function LoadBadge({ isFull, loadLabel }: { isFull: boolean; loadLabel: string }) {
  return <Badge variant={isFull ? 'danger' : 'outline'}>{isFull ? `Full ${loadLabel}` : loadLabel}</Badge>;
}

export function StudentStatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  if (normalized === 'ACTIVE') {
    return <Badge variant="success">Active</Badge>;
  }

  if (normalized === 'PROPOSAL_SUBMITTED') {
    return <Badge variant="default">Proposal submitted</Badge>;
  }

  if (normalized === 'PRE_GRC_APPROVED') {
    return <Badge variant="success">Pre-GRC approved</Badge>;
  }

  if (normalized === 'GRC_APPROVED') {
    return <Badge variant="success">GRC approved</Badge>;
  }

  if (normalized === 'THESIS_IN_PROGRESS') {
    return <Badge variant="default">Thesis in progress</Badge>;
  }

  if (normalized === 'GRADUATED') {
    return <Badge variant="default">Graduated</Badge>;
  }

  if (normalized === 'DROPPED') {
    return <Badge variant="danger">Dropped</Badge>;
  }

  return <Badge variant="muted">Inactive</Badge>;
}

const proposalLabels: Record<string, string> = {
  NOT_STARTED: 'Not started',
  DRAFTING: 'Drafting',
  SUBMITTED: 'Submitted',
  RETURNED_FOR_CHANGES: 'Returned for changes',
  APPROVED: 'Approved',
  REJECTED: 'Rejected'
};

export function ProposalStatusBadge({ status }: { status: string }) {
  const variant =
    status === 'APPROVED'
      ? 'success'
      : status === 'RETURNED_FOR_CHANGES'
        ? 'warning'
        : status === 'REJECTED'
          ? 'danger'
          : status === 'SUBMITTED'
            ? 'default'
            : 'muted';

  return <Badge variant={variant}>{proposalLabels[status] ?? status}</Badge>;
}

export function ReviewDecisionBadge({ decision }: { decision: string }) {
  const variant =
    decision === 'APPROVED_FOR_GRC' || decision.startsWith('ACCEPTED')
      ? 'success'
      : decision === 'REJECTED'
        ? 'danger'
        : 'warning';

  return <Badge variant={variant}>{decision.replaceAll('_', ' ')}</Badge>;
}

export function ProgressStatusBadge({ status }: { status: string }) {
  const variant =
    status === 'SATISFACTORY'
      ? 'success'
      : status === 'DELAYED'
        ? 'danger'
        : status === 'NEEDS_IMPROVEMENT'
          ? 'warning'
          : 'muted';

  return <Badge variant={variant}>{status.replaceAll('_', ' ')}</Badge>;
}

export function PresentationBadge({ presentationDone }: { presentationDone: boolean }) {
  return (
    <Badge variant={presentationDone ? 'success' : 'outline'}>
      {presentationDone ? 'Presented' : 'Not presented'}
    </Badge>
  );
}
