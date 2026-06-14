"use client";

import { useEffect } from 'react';
import { useForm, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supervisorSchema, type SupervisorInput } from '@/lib/validation';

interface SupervisorFormProps {
  defaultValues?: Partial<SupervisorInput>;
  onSubmit: (values: SupervisorInput) => Promise<void> | void;
  onCancel: () => void;
}

export function SupervisorForm({ defaultValues, onSubmit, onCancel }: SupervisorFormProps) {
  const methods = useForm<SupervisorInput>({
    resolver: zodResolver(supervisorSchema),
    defaultValues: {
      fullName: '',
      designation: '',
      department: '',
      specialization: '',
      email: '',
      phone: '',
      maxStudentLimit: 5,
      isActive: true,
      ...defaultValues
    }
  });

  useEffect(() => {
    methods.reset({
      fullName: '',
      designation: '',
      department: '',
      specialization: '',
      email: '',
      phone: '',
      maxStudentLimit: 5,
      isActive: true,
      ...defaultValues
    });
  }, [defaultValues, methods]);

  return (
    <FormProvider {...methods}>
      <form className="grid gap-4 md:grid-cols-2" onSubmit={methods.handleSubmit(async (values) => onSubmit(values))}>
        <Field name="fullName" label="Full Name" />
        <Field name="designation" label="Designation" />
        <Field name="department" label="Department" />
        <Field name="specialization" label="Specialization" />
        <Field name="email" label="Email" type="email" />
        <Field name="phone" label="Phone" />
        <Field name="maxStudentLimit" label="Max Student Limit" type="number" />

        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Status</span>
          <Select {...methods.register('isActive')}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </label>

        <div className="md:col-span-2 flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save Supervisor</Button>
        </div>
      </form>
    </FormProvider>
  );
}

interface FieldProps {
  name: keyof SupervisorInput;
  label: string;
  type?: string;
}

function Field({ name, label, type = 'text' }: FieldProps) {
  const methods = useFormContext<SupervisorInput>();

  return (
    <label className="space-y-1.5 text-sm font-medium text-slate-700">
      <span>{label}</span>
      <Input type={type} {...methods.register(name)} />
    </label>
  );
}