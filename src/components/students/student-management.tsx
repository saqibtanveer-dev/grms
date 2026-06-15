"use client";

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Form } from '@/components/ui/form';
import { EligibilityBadge, StudentStatusBadge } from '@/components/shared/status-badge';
import { useToast } from '@/components/ui/toast';
import { studentSchema, type StudentInput } from '@/lib/validation';
import type { StudentViewModel } from '@/lib/view-models';
import { SectionHeading } from '@/components/ui/section-heading';

interface StudentManagementProps {
  initialStudents: StudentViewModel[];
}

const defaultValues: StudentInput = {
  fullName: '',
  fatherName: '',
  rollNumber: '',
  registrationNumber: '',
  email: '',
  phone: '',
  program: '',
  department: '',
  sessionYear: '',
  semester: 1,
  cgpa: 3,
  courseworkCompleted: true,
  proposalSubmitted: false,
  currentStatus: 'ACTIVE',
  remarks: ''
};

function StudentFormDialog({ student, onClose, onSaved }: { student: StudentViewModel | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const form = useForm<StudentInput>({
    resolver: zodResolver(studentSchema),
    defaultValues: student
      ? {
          id: student.id,
          fullName: student.fullName,
          fatherName: student.fatherName,
          rollNumber: student.rollNumber,
          registrationNumber: student.registrationNumber,
          email: student.email,
          phone: student.phone,
          program: student.program,
          department: student.department,
          sessionYear: student.sessionYear,
          semester: student.semester,
          cgpa: student.cgpa,
          courseworkCompleted: student.courseworkCompleted,
          proposalSubmitted: student.proposalSubmitted,
          currentStatus: student.currentStatus,
          remarks: student.remarks ?? ''
        }
      : defaultValues
  });
  const firstError = Object.values(form.formState.errors)[0]?.message;

  async function handleSubmit(values: StudentInput) {
    const response = await fetch(student ? `/api/students/${student.id}` : '/api/students', {
      method: student ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values)
    });

    const result = await response.json();

    if (!response.ok) {
      toast({ title: 'Student save failed', description: result.error ?? 'Please check the form and try again.', tone: 'error' });
      return;
    }

    toast({ title: student ? 'Student updated' : 'Student created', description: result.student?.fullName ?? values.fullName });
    onSaved();
    onClose();
  }

  return (
    <Dialog open title={student ? 'Edit Student' : 'Add Student'} description="Maintain research student records." onClose={onClose}>
      <Form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>Full name</Label>
          <Input {...form.register('fullName')} />
        </div>
        <div>
          <Label>Father name</Label>
          <Input {...form.register('fatherName')} />
        </div>
        <div>
          <Label>Roll number</Label>
          <Input {...form.register('rollNumber')} />
        </div>
        <div>
          <Label>Registration number</Label>
          <Input {...form.register('registrationNumber')} />
        </div>
        <div>
          <Label>Email</Label>
          <Input type="email" {...form.register('email')} />
        </div>
        <div>
          <Label>Phone</Label>
          <Input {...form.register('phone')} />
        </div>
        <div>
          <Label>Program</Label>
          <Input {...form.register('program')} />
        </div>
        <div>
          <Label>Department</Label>
          <Input {...form.register('department')} />
        </div>
        <div>
          <Label>Session year</Label>
          <Input {...form.register('sessionYear')} />
        </div>
        <div>
          <Label>Semester</Label>
          <Input type="number" min="1" max="8" {...form.register('semester', { valueAsNumber: true })} />
        </div>
        <div>
          <Label>CGPA</Label>
          <Input type="number" min="0" max="4" step="0.01" {...form.register('cgpa', { valueAsNumber: true })} />
        </div>
        <div>
          <Label>Status</Label>
          <Select {...form.register('currentStatus')}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="PROPOSAL_SUBMITTED">Proposal submitted</option>
            <option value="PRE_GRC_APPROVED">Pre-GRC approved</option>
            <option value="GRC_APPROVED">GRC approved</option>
            <option value="THESIS_IN_PROGRESS">Thesis in progress</option>
            <option value="GRADUATED">Graduated</option>
            <option value="DROPPED">Dropped</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" {...form.register('courseworkCompleted')} /> Coursework completed
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" {...form.register('proposalSubmitted')} /> Proposal submitted
        </label>
        <div className="md:col-span-2">
          <Label>Remarks</Label>
          <Textarea rows={4} {...form.register('remarks')} />
        </div>
        {firstError ? <p className="md:col-span-2 text-sm text-rose-600">{String(firstError)}</p> : null}
        <div className="md:col-span-2 flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Saving...' : 'Save student'}
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

export function StudentManagement({ initialStudents }: StudentManagementProps) {
  const { toast } = useToast();
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'eligible' | 'assigned' | 'unassigned'>('all');
  const [editingStudent, setEditingStudent] = useState<StudentViewModel | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const haystack = [student.fullName, student.rollNumber, student.email, student.department, student.program].join(' ').toLowerCase();
      const matchesSearch = haystack.includes(search.toLowerCase());
      const matchesFilter =
        filter === 'all' ||
        (filter === 'eligible' && student.isEligible) ||
        (filter === 'assigned' && Boolean(student.assignedSupervisorName)) ||
        (filter === 'unassigned' && !student.assignedSupervisorName);

      return matchesSearch && matchesFilter;
    });
  }, [students, search, filter]);

  async function removeStudent(id: string) {
    if (!confirm('Delete this student record?')) {
      return;
    }

    const response = await fetch(`/api/students/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const result = await response.json();
      toast({ title: 'Student delete failed', description: result.error ?? 'Please try again.', tone: 'error' });
      return;
    }

    setStudents((current) => current.filter((student) => student.id !== id));
    toast({ title: 'Student deleted', tone: 'success' });
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Student Management"
        description="Create, update, search, and review research students."
        actions={
          <Button type="button" onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add student
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent>
            <p className="text-sm text-slate-500">Total students</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{students.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-slate-500">Eligible</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{students.filter((student) => student.isEligible).length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-slate-500">Assigned</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{students.filter((student) => student.assignedSupervisorName).length}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid gap-3 md:grid-cols-[1fr_14rem]">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
              <Search className="h-4 w-4 text-slate-400" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students" className="border-0 bg-transparent px-0 focus:ring-0" />
            </div>
            <Select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
              <option value="all">All students</option>
              <option value="eligible">Eligible</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Roll</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Eligibility</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Supervisor</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">{student.fullName}</div>
                      <div className="text-xs text-slate-500">{student.department}</div>
                    </TableCell>
                    <TableCell>{student.rollNumber}</TableCell>
                    <TableCell>{student.program}</TableCell>
                    <TableCell>
                      <EligibilityBadge isEligible={student.isEligible} />
                    </TableCell>
                    <TableCell>
                      <StudentStatusBadge status={student.currentStatus} />
                    </TableCell>
                    <TableCell>{student.assignedSupervisorName ?? 'Unassigned'}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" type="button" onClick={() => setEditingStudent(student)}>
                          <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button variant="destructive" size="sm" type="button" onClick={() => removeStudent(student.id)}>
                          <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-slate-500">
                      No student records match the current search.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {isCreateOpen ? <StudentFormDialog student={null} onClose={() => setIsCreateOpen(false)} onSaved={() => window.location.reload()} /> : null}
      {editingStudent ? <StudentFormDialog student={editingStudent} onClose={() => setEditingStudent(null)} onSaved={() => window.location.reload()} /> : null}
    </div>
  );
}
