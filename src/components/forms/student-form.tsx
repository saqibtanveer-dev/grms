"use client";

import { useEffect } from 'react';
import { useForm, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { studentSchema, type StudentInput } from '@/lib/validation';

interface StudentFormProps {
  defaultValues?: Partial<StudentInput>;
  onSubmit: (values: StudentInput) => Promise<void> | void;
  onCancel: () => void;
}

export function StudentForm({ defaultValues, onSubmit, onCancel }: StudentFormProps) {
  const methods = useForm<StudentInput>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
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
      remarks: '',
      ...defaultValues
    }
  });

  useEffect(() => {
    methods.reset({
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
      remarks: '',
      ...defaultValues
    });
  }, [defaultValues, methods]);

  return (
    <FormProvider {...methods}>
      <form className="grid gap-4 md:grid-cols-2" onSubmit={methods.handleSubmit(async (values) => onSubmit(values))}>
        <Field name="fullName" label="Full Name" />
        <Field name="fatherName" label="Father Name" />
        <Field name="rollNumber" label="Roll Number" />
        <Field name="registrationNumber" label="Registration Number" />
        <Field name="email" label="Email" type="email" />
        <Field name="phone" label="Phone" />
        <Field name="program" label="Program" />
        <Field name="department" label="Department" />
        <Field name="sessionYear" label="Session Year" />
        <Field name="semester" label="Semester" type="number" />
        <Field name="cgpa" label="CGPA" type="number" step="0.01" />

        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Current Status</span>
          <Select {...methods.register('currentStatus')}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="GRADUATED">Graduated</option>
            <option value="DROPPED">Dropped</option>
          </Select>
        </label>

        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Coursework Completed</span>
          <Select {...methods.register('courseworkCompleted')}>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </Select>
        </label>

        <label className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Proposal Submitted</span>
          <Select {...methods.register('proposalSubmitted')}>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </Select>
        </label>

        <div className="md:col-span-2">
          <label className="space-y-1.5 text-sm font-medium text-slate-700">
            <span>Remarks</span>
            <Textarea {...methods.register('remarks')} />
          </label>
        </div>

        <div className="md:col-span-2 flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save Student</Button>
        </div>
      </form>
    </FormProvider>
  );
}

interface FieldProps {
  name: keyof StudentInput;
  label: string;
  type?: string;
  step?: string;
}

function Field({ name, label, type = 'text', step }: FieldProps) {
  return (
    <label className="space-y-1.5 text-sm font-medium text-slate-700">
      <span>{label}</span>
      <Input type={type} step={step} {...useFormContextRegister(name)} />
    </label>
  );
}

function useFormContextRegister(name: keyof StudentInput) {
  const methods = useFormContext<StudentInput>();

  return methods.register(name);
}
