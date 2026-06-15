"use client";

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Gavel, Plus, RefreshCcw } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { ProposalStatusBadge, ReviewDecisionBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SectionHeading } from '@/components/ui/section-heading';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { grcReviewSchema, type GRCReviewInput } from '@/lib/validation';
import type { ProposalViewModel } from '@/lib/view-models';

const today = new Date().toISOString().slice(0, 10);
const defaultValues: GRCReviewInput = {
  proposalId: '',
  meetingDate: today,
  committeeMembers: '',
  decision: 'PENDING',
  comments: '',
  requiredChanges: '',
  nextReviewDate: '',
  attachmentUrl: ''
};

function GRCReviewDialog({
  proposals,
  onClose,
  onSaved
}: {
  proposals: ProposalViewModel[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { toast } = useToast();
  const form = useForm<GRCReviewInput>({
    resolver: zodResolver(grcReviewSchema),
    defaultValues
  });
  const selectedProposal = proposals.find((proposal) => proposal.id === form.watch('proposalId')) ?? null;
  const firstError = Object.values(form.formState.errors)[0]?.message;

  async function handleSubmit(values: GRCReviewInput) {
    const response = await fetch('/api/grc-reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values)
    });
    const result = await response.json();

    if (!response.ok) {
      toast({ title: 'GRC review failed', description: result.error ?? 'Please try again.', tone: 'error' });
      return;
    }

    toast({ title: 'GRC review recorded', description: 'The committee decision and student workflow status were updated.' });
    await onSaved();
    onClose();
  }

  return (
    <Dialog open title="Add GRC Review" description="Only proposals approved for GRC by the latest Pre-GRC review are available." onClose={onClose}>
      <Form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <div>
          <Label>Pre-GRC approved proposal</Label>
          <Select {...form.register('proposalId')}>
            <option value="">Select proposal</option>
            {proposals.map((proposal) => (
              <option key={proposal.id} value={proposal.id}>{proposal.student.fullName} - {proposal.title}</option>
            ))}
          </Select>
        </div>
        <div className="grid gap-3 rounded-xl border border-cyan-100 bg-cyan-50 p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Student</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{selectedProposal ? `${selectedProposal.student.fullName} - ${selectedProposal.student.rollNumber}` : 'Auto-filled'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Supervisor</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{selectedProposal?.supervisor.fullName ?? 'Auto-filled'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Proposal title</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{selectedProposal?.title ?? 'Auto-filled'}</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><Label>Meeting date</Label><Input type="date" {...form.register('meetingDate')} /></div>
          <div>
            <Label>Decision</Label>
            <Select {...form.register('decision')}>
              <option value="PENDING">Pending</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="ACCEPTED_WITH_MINOR_CHANGES">Accepted with minor changes</option>
              <option value="ACCEPTED_WITH_MAJOR_CHANGES">Accepted with major changes</option>
              <option value="REJECTED">Rejected</option>
              <option value="RE_PRESENT">Re-present</option>
            </Select>
          </div>
        </div>
        <div><Label>Committee members</Label><Textarea rows={3} {...form.register('committeeMembers')} placeholder="One member per line or comma-separated" /></div>
        <div><Label>Comments</Label><Textarea rows={4} {...form.register('comments')} /></div>
        <div><Label>Required changes</Label><Textarea rows={4} {...form.register('requiredChanges')} /></div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><Label>Next review date</Label><Input type="date" {...form.register('nextReviewDate')} /></div>
          <div><Label>Attachment URL</Label><Input type="url" {...form.register('attachmentUrl')} placeholder="https://..." /></div>
        </div>
        {firstError ? <p className="text-sm text-rose-600">{String(firstError)}</p> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            <Gavel className="mr-2 h-4 w-4" />{form.formState.isSubmitting ? 'Recording...' : 'Record review'}
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

export function GRCManagement({ initialProposals }: { initialProposals: ProposalViewModel[] }) {
  const { toast } = useToast();
  const [proposals, setProposals] = useState(initialProposals);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const reviewable = proposals.filter((proposal) => proposal.preGRCReviews[0]?.decision === 'APPROVED_FOR_GRC');
  const history = useMemo(
    () =>
      proposals
        .flatMap((proposal) => proposal.grcReviews.map((review) => ({ ...review, proposal })))
        .sort((a, b) => new Date(b.meetingDate).getTime() - new Date(a.meetingDate).getTime()),
    [proposals]
  );

  async function refreshData() {
    const response = await fetch('/api/grc-reviews');
    const result = await response.json();
    if (!response.ok) {
      toast({ title: 'Refresh failed', description: result.error ?? 'Unable to refresh GRC data.', tone: 'error' });
      return;
    }
    setProposals(result.proposals);
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="GRC Review"
        description="Record committee decisions for proposals approved by Pre-GRC."
        actions={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={refreshData}><RefreshCcw className="mr-2 h-4 w-4" /> Refresh</Button>
            <Button type="button" onClick={() => setIsCreateOpen(true)} disabled={reviewable.length === 0}><Plus className="mr-2 h-4 w-4" /> Add review</Button>
          </div>
        }
      />

      <Card>
        <CardHeader><CardTitle>Approved for GRC</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {reviewable.map((proposal) => (
            <div key={proposal.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-medium text-slate-900">{proposal.student.fullName}</p><p className="text-xs text-slate-500">{proposal.supervisor.fullName}</p></div>
                <ProposalStatusBadge status={proposal.status} />
              </div>
              <p className="mt-3 text-sm text-slate-600">{proposal.title}</p>
            </div>
          ))}
          {reviewable.length === 0 ? <p className="text-sm text-slate-500">No proposal has a latest Pre-GRC decision of APPROVED_FOR_GRC.</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>GRC Review Records</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <Table>
              <TableHeader><TableRow><TableHead>Student / Supervisor</TableHead><TableHead>Proposal</TableHead><TableHead>Meeting</TableHead><TableHead>Committee</TableHead><TableHead>Decision</TableHead><TableHead>Comments / Changes</TableHead></TableRow></TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell><div className="font-medium text-slate-900">{item.proposal.student.fullName}</div><div className="text-xs text-slate-500">{item.proposal.supervisor.fullName}</div></TableCell>
                    <TableCell>{item.proposal.title}</TableCell>
                    <TableCell><div>{new Date(item.meetingDate).toLocaleDateString()}</div>{item.nextReviewDate ? <div className="text-xs text-slate-500">Next: {new Date(item.nextReviewDate).toLocaleDateString()}</div> : null}</TableCell>
                    <TableCell className="max-w-xs">{item.committeeMembers.join(', ')}</TableCell>
                    <TableCell><ReviewDecisionBadge decision={item.decision} /></TableCell>
                    <TableCell className="max-w-md"><p>{item.comments ?? 'No comments'}</p>{item.requiredChanges ? <p className="mt-1 text-xs text-amber-700">Changes: {item.requiredChanges}</p> : null}</TableCell>
                  </TableRow>
                ))}
                {history.length === 0 ? <TableRow><TableCell colSpan={6} className="py-8 text-center text-slate-500">No GRC reviews recorded yet.</TableCell></TableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {isCreateOpen ? <GRCReviewDialog proposals={reviewable} onClose={() => setIsCreateOpen(false)} onSaved={refreshData} /> : null}
    </div>
  );
}
