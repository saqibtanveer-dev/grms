"use client";

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, Pencil, Plus, RefreshCcw, Search } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { PresentationBadge, ProgressStatusBadge } from '@/components/shared/status-badge';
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
import { progressReviewSchema, type ProgressReviewInput } from '@/lib/validation';
import type { ProgressReviewStudentOption, ProgressReviewViewModel } from '@/lib/view-models';

const today = new Date().toISOString().slice(0, 10);
const reviewTypeLabels: Record<string, string> = {
  THREE_MONTH: '3-Month',
  SIX_MONTH: '6-Month',
  NINE_MONTH: '9-Month',
  CUSTOM: 'Custom'
};

const defaultValues: ProgressReviewInput = {
  studentId: '',
  reviewType: 'THREE_MONTH',
  reviewDate: today,
  progressPercentage: 0,
  presentationDone: false,
  supervisorRemarks: '',
  studentIssues: '',
  nextDeadline: '',
  status: 'PENDING',
  attachmentUrl: ''
};

function ProgressReviewFormDialog({
  review,
  students,
  onClose,
  onSaved
}: {
  review: ProgressReviewViewModel | null;
  students: ProgressReviewStudentOption[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { toast } = useToast();
  const form = useForm<ProgressReviewInput>({
    resolver: zodResolver(progressReviewSchema),
    defaultValues: review
      ? {
          id: review.id,
          studentId: review.studentId,
          reviewType: review.reviewType,
          reviewDate: new Date(review.reviewDate).toISOString().slice(0, 10),
          progressPercentage: review.progressPercentage,
          presentationDone: review.presentationDone,
          supervisorRemarks: review.supervisorRemarks ?? '',
          studentIssues: review.studentIssues ?? '',
          nextDeadline: review.nextDeadline
            ? new Date(review.nextDeadline).toISOString().slice(0, 10)
            : '',
          status: review.status,
          attachmentUrl: review.attachmentUrl ?? ''
        }
      : defaultValues
  });
  const selectedStudentId = form.watch('studentId');
  const selectedStudent = review
    ? {
        fullName: review.student.fullName,
        rollNumber: review.student.rollNumber,
        supervisorName: review.supervisor.fullName,
        proposalTitle: review.proposal?.title ?? null
      }
    : students.find((student) => student.id === selectedStudentId) ?? null;
  const firstError = Object.values(form.formState.errors)[0]?.message;

  async function handleSubmit(values: ProgressReviewInput) {
    const response = await fetch(
      review ? `/api/progress-reviews/${review.id}` : '/api/progress-reviews',
      {
        method: review ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      }
    );
    const result = await response.json();

    if (!response.ok) {
      toast({
        title: 'Progress review save failed',
        description: result.error ?? 'Please check the form and try again.',
        tone: 'error'
      });
      return;
    }

    toast({ title: review ? 'Progress review updated' : 'Progress review created' });
    await onSaved();
    onClose();
  }

  return (
    <Dialog
      open
      title={review ? 'Edit Progress Review' : 'Add Progress Review'}
      description="Only students with an accepted GRC decision and active supervisor are available."
      onClose={onClose}
    >
      <Form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <div>
          <Label>Student</Label>
          {review ? <input type="hidden" {...form.register('studentId')} /> : null}
          <Select
            {...(!review ? form.register('studentId') : {})}
            value={review ? review.studentId : undefined}
            disabled={Boolean(review)}
          >
            <option value="">Select eligible student</option>
            {review ? (
              <option value={review.studentId}>
                {review.student.fullName} - {review.student.rollNumber}
              </option>
            ) : null}
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.fullName} - {student.rollNumber}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-3 rounded-xl border border-cyan-100 bg-cyan-50 p-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Supervisor</p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {selectedStudent?.supervisorName ?? 'Auto-filled from active assignment'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Research proposal</p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {selectedStudent?.proposalTitle ?? 'Auto-filled when available'}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Review type</Label>
            <Select {...form.register('reviewType')}>
              <option value="THREE_MONTH">3-Month</option>
              <option value="SIX_MONTH">6-Month</option>
              <option value="NINE_MONTH">9-Month</option>
              <option value="CUSTOM">Custom</option>
            </Select>
          </div>
          <div><Label>Review date</Label><Input type="date" {...form.register('reviewDate')} /></div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Progress percentage</Label>
            <Input type="number" min="0" max="100" {...form.register('progressPercentage')} />
          </div>
          <div>
            <Label>Status</Label>
            <Select {...form.register('status')}>
              <option value="PENDING">Pending</option>
              <option value="SATISFACTORY">Satisfactory</option>
              <option value="NEEDS_IMPROVEMENT">Needs improvement</option>
              <option value="DELAYED">Delayed</option>
            </Select>
          </div>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
          <input type="checkbox" {...form.register('presentationDone')} />
          Three-month thesis presentation completed
        </label>
        <div><Label>Supervisor remarks</Label><Textarea rows={4} {...form.register('supervisorRemarks')} /></div>
        <div><Label>Student issues</Label><Textarea rows={4} {...form.register('studentIssues')} /></div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><Label>Next deadline</Label><Input type="date" {...form.register('nextDeadline')} /></div>
          <div><Label>Attachment URL</Label><Input type="url" {...form.register('attachmentUrl')} placeholder="https://..." /></div>
        </div>
        {firstError ? <p className="text-sm text-rose-600">{String(firstError)}</p> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Saving...' : 'Save review'}
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

function ProgressReviewDetailsDialog({
  review,
  onClose
}: {
  review: ProgressReviewViewModel;
  onClose: () => void;
}) {
  return (
    <Dialog open title="Progress Review Details" description={`${review.student.fullName} - ${reviewTypeLabels[review.reviewType]}`} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <ProgressStatusBadge status={review.status} />
          <PresentationBadge presentationDone={review.presentationDone} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['Student', `${review.student.fullName} - ${review.student.rollNumber}`],
            ['Supervisor', review.supervisor.fullName],
            ['Proposal', review.proposal?.title ?? 'Not linked'],
            ['Review date', new Date(review.reviewDate).toLocaleDateString()],
            ['Progress', `${review.progressPercentage}%`],
            ['Next deadline', review.nextDeadline ? new Date(review.nextDeadline).toLocaleDateString() : 'Not set'],
            ['Attachment', review.attachmentUrl ?? 'Not provided']
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
              <p className="mt-1 break-words text-sm text-slate-900">{value}</p>
            </div>
          ))}
        </div>
        {[
          ['Supervisor remarks', review.supervisorRemarks],
          ['Student issues', review.studentIssues]
        ].map(([label, value]) => (
          <section key={label}>
            <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
            <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 p-4 text-sm text-slate-600">
              {value || 'Not provided'}
            </p>
          </section>
        ))}
        <div className="flex justify-end"><Button type="button" variant="outline" onClick={onClose}>Close</Button></div>
      </div>
    </Dialog>
  );
}

export function ProgressReviewManagement({
  initialReviews,
  initialStudents
}: {
  initialReviews: ProgressReviewViewModel[];
  initialStudents: ProgressReviewStudentOption[];
}) {
  const { toast } = useToast();
  const [reviews, setReviews] = useState(initialReviews);
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProgressReviewViewModel | null>(null);
  const [viewing, setViewing] = useState<ProgressReviewViewModel | null>(null);

  const filteredReviews = useMemo(() => {
    const term = search.toLowerCase();

    return reviews.filter((review) => {
      const matchesSearch = [
        review.student.fullName,
        review.student.rollNumber,
        review.supervisor.fullName,
        review.reviewType,
        review.status
      ].join(' ').toLowerCase().includes(term);
      const matchesType = typeFilter === 'ALL' || review.reviewType === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || review.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [reviews, search, statusFilter, typeFilter]);

  async function refreshData() {
    const response = await fetch('/api/progress-reviews');
    const result = await response.json();

    if (!response.ok) {
      toast({ title: 'Refresh failed', description: result.error ?? 'Unable to refresh progress reviews.', tone: 'error' });
      return;
    }

    setReviews(result.reviews);
    setStudents(result.students);
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Progress Reviews"
        description="Track periodic thesis progress and three-month presentations after GRC acceptance."
        actions={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={refreshData}><RefreshCcw className="mr-2 h-4 w-4" /> Refresh</Button>
            <Button type="button" onClick={() => setIsCreateOpen(true)} disabled={students.length === 0}><Plus className="mr-2 h-4 w-4" /> Add review</Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent><p className="text-sm text-slate-500">Total reviews</p><p className="mt-2 text-3xl font-semibold">{reviews.length}</p></CardContent></Card>
        <Card><CardContent><p className="text-sm text-slate-500">Pending</p><p className="mt-2 text-3xl font-semibold">{reviews.filter((review) => review.status === 'PENDING').length}</p></CardContent></Card>
        <Card><CardContent><p className="text-sm text-slate-500">Delayed</p><p className="mt-2 text-3xl font-semibold">{reviews.filter((review) => review.status === 'DELAYED').length}</p></CardContent></Card>
        <Card><CardContent><p className="text-sm text-slate-500">Eligible students</p><p className="mt-2 text-3xl font-semibold">{students.length}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Progress Review Records</CardTitle></CardHeader>
        <CardContent>
          <div className="mb-4 grid gap-3 lg:grid-cols-[1fr_13rem_13rem]">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
              <Search className="h-4 w-4 text-slate-400" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student, roll, supervisor, type, status" className="border-0 bg-transparent px-0 focus:ring-0" />
            </div>
            <Select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="ALL">All review types</option>
              <option value="THREE_MONTH">3-Month</option>
              <option value="SIX_MONTH">6-Month</option>
              <option value="NINE_MONTH">9-Month</option>
              <option value="CUSTOM">Custom</option>
            </Select>
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="SATISFACTORY">Satisfactory</option>
              <option value="NEEDS_IMPROVEMENT">Needs improvement</option>
              <option value="DELAYED">Delayed</option>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <Table>
              <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Supervisor</TableHead><TableHead>Review</TableHead><TableHead>Progress</TableHead><TableHead>Presentation</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {filteredReviews.map((review) => (
                  <TableRow key={review.id}>
                    <TableCell><div className="font-medium text-slate-900">{review.student.fullName}</div><div className="text-xs text-slate-500">{review.student.rollNumber}</div></TableCell>
                    <TableCell>{review.supervisor.fullName}</TableCell>
                    <TableCell><div>{reviewTypeLabels[review.reviewType]}</div><div className="text-xs text-slate-500">{new Date(review.reviewDate).toLocaleDateString()}</div></TableCell>
                    <TableCell className="min-w-36"><div className="flex items-center justify-between text-xs"><span>{review.progressPercentage}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-cyan-600" style={{ width: `${review.progressPercentage}%` }} /></div></TableCell>
                    <TableCell><PresentationBadge presentationDone={review.presentationDone} /></TableCell>
                    <TableCell><ProgressStatusBadge status={review.status} /></TableCell>
                    <TableCell><div className="flex justify-end gap-2"><Button type="button" size="sm" variant="ghost" onClick={() => setViewing(review)}><Eye className="mr-1 h-3.5 w-3.5" /> View</Button><Button type="button" size="sm" variant="outline" onClick={() => setEditing(review)}><Pencil className="mr-1 h-3.5 w-3.5" /> Edit</Button></div></TableCell>
                  </TableRow>
                ))}
                {filteredReviews.length === 0 ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-slate-500">No progress reviews match the current filters.</TableCell></TableRow> : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {isCreateOpen ? <ProgressReviewFormDialog review={null} students={students} onClose={() => setIsCreateOpen(false)} onSaved={refreshData} /> : null}
      {editing ? <ProgressReviewFormDialog review={editing} students={students} onClose={() => setEditing(null)} onSaved={refreshData} /> : null}
      {viewing ? <ProgressReviewDetailsDialog review={viewing} onClose={() => setViewing(null)} /> : null}
    </div>
  );
}
