import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export function Card({ elevated = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border-default min-w-0',
        elevated ? 'bg-bg-elevated shadow-sm' : 'bg-bg-surface',
        className,
      )}
      {...props}
    />
  );
}
