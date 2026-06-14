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
import { LoadBadge } from '@/components/shared/status-badge';
import { useToast } from '@/components/ui/toast';
import { supervisorSchema, type SupervisorInput } from '@/lib/validation';
import type { SupervisorViewModel } from '@/lib/view-models';
import { SectionHeading } from '@/components/ui/section-heading';

interface SupervisorManagementProps {
  initialSupervisors: SupervisorViewModel[];
}

const defaultValues: SupervisorInput = {
  fullName: '',
  designation: '',
  department: '',
  specialization: '',
  email: '',
  phone: '',
  maxStudentLimit: 5,
  isActive: true
};

function SupervisorFormDialog({ supervisor, onClose, onSaved }: { supervisor: SupervisorViewModel | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const form = useForm<SupervisorInput>({
    resolver: zodResolver(supervisorSchema),
    defaultValues: supervisor
      ? {
          id: supervisor.id,
          fullName: supervisor.fullName,
          designation: supervisor.designation,
          department: supervisor.department,
          specialization: supervisor.specialization,
          email: supervisor.email,
          phone: supervisor.phone,
          maxStudentLimit: supervisor.maxStudentLimit,
          isActive: supervisor.isActive
        }
      : defaultValues
  });
  const firstError = Object.values(form.formState.errors)[0]?.message;

  async function handleSubmit(values: SupervisorInput) {
    const response = await fetch(supervisor ? `/api/supervisors/${supervisor.id}` : '/api/supervisors', {
      method: supervisor ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values)
    });

    const result = await response.json();

    if (!response.ok) {
      toast({ title: 'Supervisor save failed', description: result.error ?? 'Please check the form and try again.', tone: 'error' });
      return;
    }

    toast({ title: supervisor ? 'Supervisor updated' : 'Supervisor created', description: result.supervisor?.fullName ?? values.fullName });
    onSaved();
    onClose();
  }

  return (
    <Dialog open title={supervisor ? 'Edit Supervisor' : 'Add Supervisor'} description="Maintain research supervisor records." onClose={onClose}>
      <Form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>Full name</Label>
          <Input {...form.register('fullName')} />
        </div>
        <div>
          <Label>Designation</Label>
          <Input {...form.register('designation')} />
        </div>
        <div>
          <Label>Department</Label>
          <Input {...form.register('department')} />
        </div>
        <div>
          <Label>Specialization</Label>
          <Input {...form.register('specialization')} />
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
          <Label>Max student limit</Label>
          <Input type="number" min="1" max="50" {...form.register('maxStudentLimit', { valueAsNumber: true })} />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700 md:pt-7">
          <input type="checkbox" {...form.register('isActive')} /> Active supervisor
        </label>
        {firstError ? <p className="md:col-span-2 text-sm text-rose-600">{String(firstError)}</p> : null}
        <div className="md:col-span-2 flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Saving...' : 'Save supervisor'}
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

export function SupervisorManagement({ initialSupervisors }: SupervisorManagementProps) {
  const { toast } = useToast();
  const [supervisors, setSupervisors] = useState(initialSupervisors);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'full'>('all');
  const [editingSupervisor, setEditingSupervisor] = useState<SupervisorViewModel | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filteredSupervisors = useMemo(() => {
    return supervisors.filter((supervisor) => {
      const haystack = [supervisor.fullName, supervisor.department, supervisor.specialization, supervisor.email].join(' ').toLowerCase();
      const matchesSearch = haystack.includes(search.toLowerCase());
      const matchesFilter =
        filter === 'all' ||
        (filter === 'active' && supervisor.isActive) ||
        (filter === 'full' && supervisor.isFull);

      return matchesSearch && matchesFilter;
    });
  }, [supervisors, search, filter]);

  async function removeSupervisor(id: string) {
    if (!confirm('Delete this supervisor record?')) {
      return;
    }

    const response = await fetch(`/api/supervisors/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const result = await response.json();
      toast({ title: 'Supervisor delete failed', description: result.error ?? 'Please try again.', tone: 'error' });
      return;
    }

    setSupervisors((current) => current.filter((supervisor) => supervisor.id !== id));
    toast({ title: 'Supervisor deleted', tone: 'success' });
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Supervisor Management"
        description="Track supervisors, their departments, and their student load."
        actions={
          <Button type="button" onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add supervisor
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent>
            <p className="text-sm text-slate-500">Total supervisors</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{supervisors.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-slate-500">Active</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{supervisors.filter((supervisor) => supervisor.isActive).length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-slate-500">At capacity</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{supervisors.filter((supervisor) => supervisor.isFull).length}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Supervisor Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid gap-3 md:grid-cols-[1fr_14rem]">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
              <Search className="h-4 w-4 text-slate-400" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search supervisors" className="border-0 bg-transparent px-0 focus:ring-0" />
            </div>
            <Select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
              <option value="all">All supervisors</option>
              <option value="active">Active only</option>
              <option value="full">At capacity</option>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Load</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSupervisors.map((supervisor) => (
                  <TableRow key={supervisor.id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">{supervisor.fullName}</div>
                      <div className="text-xs text-slate-500">{supervisor.specialization}</div>
                    </TableCell>
                    <TableCell>{supervisor.designation}</TableCell>
                    <TableCell>{supervisor.department}</TableCell>
                    <TableCell>
                      <LoadBadge isFull={supervisor.isFull} loadLabel={supervisor.loadLabel} />
                    </TableCell>
                    <TableCell>{supervisor.isActive ? 'Yes' : 'No'}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" type="button" onClick={() => setEditingSupervisor(supervisor)}>
                          <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button variant="destructive" size="sm" type="button" onClick={() => removeSupervisor(supervisor.id)}>
                          <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredSupervisors.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-slate-500">
                      No supervisor records match the current search.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {isCreateOpen ? <SupervisorFormDialog supervisor={null} onClose={() => setIsCreateOpen(false)} onSaved={() => window.location.reload()} /> : null}
      {editingSupervisor ? <SupervisorFormDialog supervisor={editingSupervisor} onClose={() => setEditingSupervisor(null)} onSaved={() => window.location.reload()} /> : null}
    </div>
  );
}
