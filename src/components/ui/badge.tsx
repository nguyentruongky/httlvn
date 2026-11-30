import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-slate-200 bg-slate-100 text-slate-700',
        primary: 'border-indigo-100 bg-indigo-50 text-indigo-700',
        secondary: 'border-emerald-100 bg-emerald-50 text-emerald-700',
        tertiary: 'border-sky-100 bg-sky-50 text-sky-700',
        quaternary: 'border-violet-100 bg-violet-50 text-violet-700',
        outline: 'border-slate-200 bg-transparent text-slate-600',
        destructive: 'border-red-100 bg-red-50 text-red-700',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant, className }))}
        {...props}
      />
    );
  }
);
Badge.displayName = 'Badge';
