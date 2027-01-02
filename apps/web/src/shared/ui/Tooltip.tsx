import { useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface TooltipProps {
  content: string;
  children: ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}

export function Tooltip({ content, children, side = 'top', className }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-border-strong bg-bg-elevated px-2 py-1 text-xs text-text-primary shadow-md',
            side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          )}
          style={{ zIndex: 'var(--z-tooltip)' }}
        >
          {content}
        </span>
      )}
    </span>
  );
}
