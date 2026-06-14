import type { ComponentProps, ReactNode } from 'react';
import { FormProvider, useFormContext, type FieldValues, type Path } from 'react-hook-form';
import { Label } from './label';
import { cn } from '@/lib/utils';

export { FormProvider };

export function Form({ children, ...props }: ComponentProps<'form'>) {
  return <form {...props}>{children}</form>;
}

interface FormFieldProps<TFieldValues extends FieldValues> {
  name: Path<TFieldValues>;
  label: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function FormField<TFieldValues extends FieldValues>({ name, label, description, children, className }: FormFieldProps<TFieldValues>) {
  const { formState } = useFormContext<TFieldValues>();
  const error = formState.errors[name]?.message as string | undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {description ? <p className="text-xs text-slate-500">{description}</p> : null}
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}