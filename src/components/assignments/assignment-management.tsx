"use client";

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RefreshCcw, ShieldPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Form } from '@/components/ui/form';
import { AssignmentBadge, EligibilityBadge, LoadBadge, StudentStatusBadge } from '@/components/shared/status-badge';
import { useToast } from '@/components/ui/toast';
import { assignmentSchema, type AssignmentInput } from '@/lib/validation';
import type { AssignmentViewModel, StudentViewModel, SupervisorViewModel } from '@/lib/view-models';
import { SectionHeading } from '@/components/ui/section-heading';

interface AssignmentManagementProps {
  initialStudents: StudentViewModel[];
  initialSupervisors: SupervisorViewModel[];
  initialAssignments: AssignmentViewModel[];
}

const defaultValues: AssignmentInput = {
  studentId: '',
  supervisorId: '',
  remarks: ''
};

function AssignmentFormCard({
  students,
  supervisors,
  onSaved
}: {
  students: StudentViewModel[];
  supervisors: SupervisorViewModel[];
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const form = useForm<AssignmentInput>({
    resolver: zodResolver(assignmentSchema),
    defaultValues
  });
  const firstError = Object.values(form.formState.errors)[0]?.message;

  const eligibleStudents = students.filter((student) => student.isEligible);
  const availableSupervisors = supervisors.filter((supervisor) => supervisor.isActive);

  async function handleSubmit(values: AssignmentInput) {
    const response = await fetch('/api/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values)
    });

    const result = await response.json();

    if (!response.ok) {
      toast({ title: 'Assignment failed', description: result.error ?? 'Please try again.', tone: 'error' });
      return;
    }

    toast({ title: 'Supervisor assigned', description: 'Assignment history has been updated.' });
    form.reset(defaultValues);
    onSaved();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assign Supervisor</CardTitle>
      </CardHeader>
      <CardContent>
        <Form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Eligible student</Label>
            <Select {...form.register('studentId')}>
              <option value="">Select student</option>
              {eligibleStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.fullName} - {student.rollNumber} ({student.cgpa.toFixed(2)})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Supervisor</Label>
            <Select {...form.register('supervisorId')}>
              <option value="">Select supervisor</option>
              {availableSupervisors.map((supervisor) => (
                <option key={supervisor.id} value={supervisor.id} disabled={supervisor.isFull}>
                  {supervisor.fullName} - {supervisor.isFull ? `Full ${supervisor.loadLabel}` : supervisor.loadLabel}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label>Remarks</Label>
            <Input {...form.register('remarks')} placeholder="Optional assignment note" />
          </div>
          {firstError ? <p className="md:col-span-2 text-sm text-rose-600">{String(firstError)}</p> : null}
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              <ShieldPlus className="mr-2 h-4 w-4" />
              {form.formState.isSubmitting ? 'Assigning...' : 'Assign supervisor'}
            </Button>
          </div>
        </Form>
      </CardContent>
    </Card>
  );
}

export function AssignmentManagement({ initialStudents, initialSupervisors, initialAssignments }: AssignmentManagementProps) {
  const { toast } = useToast();
  const [students, setStudents] = useState(initialStudents);
  const [supervisors, setSupervisors] = useState(initialSupervisors);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [search, setSearch] = useState('');

  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const haystack = [assignment.student.fullName, assignment.student.rollNumber, assignment.supervisor.fullName, assignment.supervisor.designation].join(' ').toLowerCase();
      return haystack.includes(search.toLowerCase());
    });
  }, [assignments, search]);

  async function refreshData() {
    const response = await fetch('/api/assignments');
    const result = await response.json();

    if (!response.ok) {
      toast({ title: 'Refresh failed', description: result.error ?? 'Unable to refresh assignment data.', tone: 'error' });
      return;
    }

    setAssignments(result.assignments);
    setStudents(result.students);
    setSupervisors(result.supervisors);
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Supervisor Assignment"
        description="Assign eligible students to available supervisors and preserve the full assignment history."
        actions={
          <Button type="button" variant="outline" onClick={refreshData}>
            <RefreshCcw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <AssignmentFormCard students={students} supervisors={supervisors} onSaved={refreshData} />

        <Card>
          <CardHeader>
            <CardTitle>Quick Rules</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>Only students with CGPA 3.0 or above appear in the assignment dropdown.</p>
            <p>Supervisor dropdown shows the live load, e.g. 3/5 or Full 5/5.</p>
            <p>Manual typing is disabled by using select controls only.</p>
            <p>When reassigning, the previous active assignment is preserved as history.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assignment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search assignments" className="border-0 bg-transparent px-0 focus:ring-0" />
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Supervisor</TableHead>
                  <TableHead>Assignment date</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Record</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssignments.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">{assignment.student.fullName}</div>
                      <div className="text-xs text-slate-500">{assignment.student.rollNumber}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-900">{assignment.supervisor.fullName}</div>
                      <div className="text-xs text-slate-500">{assignment.supervisor.designation}</div>
                    </TableCell>
                    <TableCell>{new Date(assignment.assignedAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant="outline">Limit {assignment.supervisor.maxStudentLimit}</Badge>
                    </TableCell>
                    <TableCell>
                      <AssignmentBadge isActive={assignment.isActive} />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <EligibilityBadge isEligible={assignment.student.cgpa >= 3} />
                        <StudentStatusBadge status={assignment.student.currentStatus} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredAssignments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-slate-500">
                      No assignment records match the current search.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
