import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          'flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400',
          'outline-none focus-visible:border-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-slate-50',
          'appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none',
          'focus-visible:border-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-slate-50',
          className
        )}
        {...props}
      />
    );
  }
);
Select.displayName = 'Select';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none min-h-[96px]',
          'focus-visible:border-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-slate-50',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={cn(
          'block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1',
          className
        )}
        {...props}
      />
    );
  }
);
Label.displayName = 'Label';

const fieldLabelClass = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600';
const fieldControlClass = 'h-11 rounded-md border-slate-200 px-3 text-sm focus-visible:border-indigo-400 focus-visible:ring-1 focus-visible:ring-indigo-300 focus-visible:ring-offset-0';

export function LabeledInput({
  id,
  label,
  className,
  ...props
}: InputProps & { label: React.ReactNode; className?: string }) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className={fieldLabelClass}>{label}</Label>
      <Input id={id} className={cn(fieldControlClass, className)} {...props} />
    </div>
  );
}

export function LabeledSelect({
  id,
  label,
  className,
  children,
  ...props
}: SelectProps & { label: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className={fieldLabelClass}>{label}</Label>
      <Select id={id} className={cn(fieldControlClass, className)} {...props}>
        {children}
      </Select>
    </div>
  );
}
