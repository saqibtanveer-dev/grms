"use client";

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { ProposalStatusBadge } from '@/components/shared/status-badge';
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
import { proposalSchema, type ProposalInput } from '@/lib/validation';
import type { ProposalStudentOption, ProposalViewModel } from '@/lib/view-models';

interface ProposalManagementProps {
  initialProposals: ProposalViewModel[];
  initialStudents: ProposalStudentOption[];
}

const defaultValues: ProposalInput = {
  studentId: '',
  title: '',
  abstract: '',
  objectives: '',
  methodology: '',
  keywords: '',
  status: 'DRAFTING',
  supervisorRemarks: '',
  attachmentUrl: ''
};

function ProposalFormDialog({
  proposal,
  students,
  onClose,
  onSaved
}: {
  proposal: ProposalViewModel | null;
  students: ProposalStudentOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const form = useForm<ProposalInput>({
    resolver: zodResolver(proposalSchema),
    defaultValues: proposal
      ? {
          id: proposal.id,
          studentId: proposal.studentId,
          title: proposal.title,
          abstract: proposal.abstract ?? '',
          objectives: proposal.objectives ?? '',
          methodology: proposal.methodology ?? '',
          keywords: proposal.keywords ?? '',
          status:
            proposal.status === 'NOT_STARTED' || proposal.status === 'DRAFTING'
              ? proposal.status
              : 'SUBMITTED',
          supervisorRemarks: proposal.supervisorRemarks ?? '',
          attachmentUrl: proposal.attachmentUrl ?? ''
        }
      : defaultValues
  });
  const firstError = Object.values(form.formState.errors)[0]?.message;
  const selectedStudentId = form.watch('studentId');
  const selectedStudent = proposal
    ? {
        fullName: proposal.student.fullName,
        rollNumber: proposal.student.rollNumber,
        supervisorName: proposal.supervisor.fullName
      }
    : students.find((student) => student.id === selectedStudentId) ?? null;

  async function handleSubmit(values: ProposalInput) {
    const response = await fetch(proposal ? `/api/proposals/${proposal.id}` : '/api/proposals', {
      method: proposal ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values)
    });
    const result = await response.json();

    if (!response.ok) {
      toast({ title: 'Proposal save failed', description: result.error ?? 'Please try again.', tone: 'error' });
      return;
    }

    toast({ title: proposal ? 'Proposal updated' : 'Proposal created' });
    onSaved();
    onClose();
  }

  return (
    <Dialog open title={proposal ? 'Edit Research Proposal' : 'Add Research Proposal'} description="Draft or submit a proposal for an eligible, assigned student." onClose={onClose}>
      <Form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4">
        <div>
          <Label>Student</Label>
          {proposal ? <input type="hidden" {...form.register('studentId')} /> : null}
          <Select {...(!proposal ? form.register('studentId') : {})} value={proposal ? proposal.studentId : undefined} disabled={Boolean(proposal)}>
            <option value="">Select eligible student</option>
            {proposal ? (
              <option value={proposal.studentId}>
                {proposal.student.fullName} - {proposal.student.rollNumber}
              </option>
            ) : null}
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.fullName} - {student.rollNumber} - {student.supervisorName}
              </option>
            ))}
          </Select>
        </div>
        <div className="rounded-xl border border-cyan-100 bg-cyan-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Assigned supervisor</p>
          <p className="mt-1 font-medium text-slate-900">
            {selectedStudent?.supervisorName ?? 'Select a student to auto-fill the supervisor'}
          </p>
          {selectedStudent ? (
            <p className="mt-1 text-xs text-slate-500">
              {selectedStudent.fullName} - {selectedStudent.rollNumber}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-cyan-700">Supervisor is read from the active assignment and cannot be typed manually.</p>
        </div>
        <div>
          <Label>Proposal title</Label>
          <Input {...form.register('title')} />
        </div>
        <div>
          <Label>Abstract</Label>
          <Textarea rows={8} {...form.register('abstract')} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Objectives</Label>
            <Textarea rows={5} {...form.register('objectives')} />
          </div>
          <div>
            <Label>Methodology</Label>
            <Textarea rows={5} {...form.register('methodology')} />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Keywords</Label>
            <Input {...form.register('keywords')} placeholder="AI, education, analytics" />
          </div>
          <div>
            <Label>Save as</Label>
            <Select {...form.register('status')}>
              {!proposal || proposal.status === 'NOT_STARTED' ? <option value="NOT_STARTED">Not started</option> : null}
              {!proposal || ['NOT_STARTED', 'DRAFTING'].includes(proposal.status) ? <option value="DRAFTING">Drafting</option> : null}
              <option value="SUBMITTED">{proposal?.status === 'RETURNED_FOR_CHANGES' ? 'Resubmit for review' : 'Submit for Pre-GRC'}</option>
            </Select>
          </div>
        </div>
        <div>
          <Label>Supervisor remarks</Label>
          <Textarea rows={3} {...form.register('supervisorRemarks')} />
        </div>
        <div>
          <Label>Attachment URL</Label>
          <Input type="url" {...form.register('attachmentUrl')} placeholder="https://..." />
        </div>
        {firstError ? <p className="text-sm text-rose-600">{String(firstError)}</p> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Saving...' : 'Save proposal'}
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

function ProposalDetailsDialog({
  proposal,
  onClose
}: {
  proposal: ProposalViewModel;
  onClose: () => void;
}) {
  const details = [
    ['Student', `${proposal.student.fullName} - ${proposal.student.rollNumber}`],
    ['Supervisor', proposal.supervisor.fullName],
    ['Department', proposal.student.department],
    ['Submission date', proposal.submissionDate ? new Date(proposal.submissionDate).toLocaleDateString() : 'Not submitted'],
    ['Keywords', proposal.keywords ?? 'Not provided'],
    ['Attachment', proposal.attachmentUrl ?? 'Not provided']
  ];

  return (
    <Dialog open title="Research Proposal Details" description={proposal.title} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">Current workflow status</p>
            <div className="mt-2"><ProposalStatusBadge status={proposal.status} /></div>
          </div>
          <p className="text-xs text-slate-500">Updated {new Date(proposal.updatedAt).toLocaleString()}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
              <p className="mt-1 break-words text-sm text-slate-900">{value}</p>
            </div>
          ))}
        </div>
        {[
          ['Abstract', proposal.abstract],
          ['Objectives', proposal.objectives],
          ['Methodology', proposal.methodology],
          ['Supervisor remarks', proposal.supervisorRemarks]
        ].map(([label, value]) => (
          <section key={label}>
            <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
            <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 p-4 text-sm leading-6 text-slate-600">
              {value || 'Not provided'}
            </p>
          </section>
        ))}
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Dialog>
  );
}

export function ProposalManagement({ initialProposals, initialStudents }: ProposalManagementProps) {
  const { toast } = useToast();
  const [proposals, setProposals] = useState(initialProposals);
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ProposalViewModel | null>(null);
  const [viewing, setViewing] = useState<ProposalViewModel | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return proposals.filter((proposal) =>
      [proposal.title, proposal.student.fullName, proposal.student.rollNumber, proposal.status]
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [proposals, search]);

  async function refreshData() {
    const response = await fetch('/api/proposals');
    const result = await response.json();
    if (!response.ok) {
      toast({ title: 'Refresh failed', description: result.error ?? 'Unable to refresh proposals.', tone: 'error' });
      return;
    }
    setProposals(result.proposals);
    setStudents(result.students);
  }

  async function removeProposal(id: string) {
    if (!confirm('Delete this draft proposal?')) return;
    const response = await fetch(`/api/proposals/${id}`, { method: 'DELETE' });
    const result = await response.json();
    if (!response.ok) {
      toast({ title: 'Delete failed', description: result.error ?? 'Unable to delete proposal.', tone: 'error' });
      return;
    }
    toast({ title: 'Draft proposal deleted' });
    await refreshData();
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Research Proposals"
        description="Prepare proposals for eligible students with active supervisor assignments."
        actions={<Button type="button" onClick={() => setIsCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add proposal</Button>}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent><p className="text-sm text-slate-500">Total proposals</p><p className="mt-2 text-3xl font-semibold">{proposals.length}</p></CardContent></Card>
        <Card><CardContent><p className="text-sm text-slate-500">Submitted</p><p className="mt-2 text-3xl font-semibold">{proposals.filter((item) => !['NOT_STARTED', 'DRAFTING'].includes(item.status)).length}</p></CardContent></Card>
        <Card><CardContent><p className="text-sm text-slate-500">Eligible without proposal</p><p className="mt-2 text-3xl font-semibold">{students.length}</p></CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Proposal Records</CardTitle></CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
            <Search className="h-4 w-4 text-slate-400" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search proposals" className="border-0 bg-transparent px-0 focus:ring-0" />
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <Table>
              <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Proposal</TableHead><TableHead>Supervisor</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {filtered.map((proposal) => {
                  const canEdit = ['NOT_STARTED', 'DRAFTING', 'SUBMITTED', 'RETURNED_FOR_CHANGES'].includes(proposal.status);
                  return (
                    <TableRow key={proposal.id}>
                      <TableCell><div className="font-medium text-slate-900">{proposal.student.fullName}</div><div className="text-xs text-slate-500">{proposal.student.rollNumber}</div></TableCell>
                      <TableCell><div className="max-w-md font-medium text-slate-900">{proposal.title}</div><div className="mt-1 text-xs text-slate-500">{proposal.keywords ?? 'No keywords'}</div></TableCell>
                      <TableCell>{proposal.supervisor.fullName}</TableCell>
                      <TableCell><ProposalStatusBadge status={proposal.status} /></TableCell>
                      <TableCell><div className="flex justify-end gap-2">
                        <Button type="button" size="sm" variant="ghost" onClick={() => setViewing(proposal)}><Eye className="mr-1 h-3.5 w-3.5" /> View</Button>
                        <Button type="button" size="sm" variant="outline" disabled={!canEdit} onClick={() => setEditing(proposal)}><Pencil className="mr-1 h-3.5 w-3.5" /> Edit</Button>
                        {['NOT_STARTED', 'DRAFTING'].includes(proposal.status) ? <Button type="button" size="sm" variant="destructive" onClick={() => removeProposal(proposal.id)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Delete</Button> : null}
                      </div></TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-slate-500">No proposals match the current search.</TableCell></TableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      {isCreateOpen ? <ProposalFormDialog proposal={null} students={students} onClose={() => setIsCreateOpen(false)} onSaved={refreshData} /> : null}
      {editing ? <ProposalFormDialog proposal={editing} students={students} onClose={() => setEditing(null)} onSaved={refreshData} /> : null}
      {viewing ? <ProposalDetailsDialog proposal={viewing} onClose={() => setViewing(null)} /> : null}
    </div>
  );
}
