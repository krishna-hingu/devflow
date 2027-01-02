import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'violet' | 'cyan';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-bg-elevated text-text-secondary border-border-default',
  accent: 'bg-accent-soft/80 text-blue-300 border-accent/30',
  success: 'bg-success-soft text-green-300 border-success/30',
  warning: 'bg-warning-soft text-amber-300 border-warning/30',
  danger: 'bg-danger-soft text-red-300 border-danger/30',
  violet: 'bg-violet-950/70 text-violet-300 border-accent-violet/30',
  cyan: 'bg-cyan-950/70 text-cyan-300 border-accent-cyan/30',
};

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
