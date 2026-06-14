"use client";

import { useEffect } from 'react';
import { useForm, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { assignmentSchema, type AssignmentInput } from '@/lib/validation';

export interface AssignmentChoice {
  value: string;
  label: string;
  disabled?: boolean;
}

interface AssignmentFormProps {
  studentOptions: AssignmentChoice[];
  supervisorOptions: AssignmentChoice[];
  onSubmit: (values: AssignmentInput) => Promise<void> | void;
  onCancel: () => void;
}

export function AssignmentForm({ studentOptions, supervisorOptions, onSubmit, onCancel }: AssignmentFormProps) {
  const methods = useForm<AssignmentInput>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      studentId: '',
      supervisorId: '',
      remarks: ''
    }
  });

  useEffect(() => {
    methods.reset({ studentId: '', supervisorId: '', remarks: '' });
  }, [methods]);

  return (
    <FormProvider {...methods}>
      <form className="grid gap-4" onSubmit={methods.handleSubmit(async (values) => onSubmit(values))}>
        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Student</span>
          <Select {...methods.register('studentId')}>
            <option value="">Select a student</option>
            {studentOptions.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>

        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Supervisor</span>
          <Select {...methods.register('supervisorId')}>
            <option value="">Select a supervisor</option>
            {supervisorOptions.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>

        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Remarks</span>
          <Textarea {...methods.register('remarks')} />
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Create Assignment</Button>
        </div>
      </form>
    </FormProvider>
  );
}