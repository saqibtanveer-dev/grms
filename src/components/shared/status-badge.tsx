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

  if (normalized === 'GRADUATED') {
    return <Badge variant="default">Graduated</Badge>;
  }

  if (normalized === 'DROPPED') {
    return <Badge variant="danger">Dropped</Badge>;
  }

  return <Badge variant="muted">Inactive</Badge>;
}