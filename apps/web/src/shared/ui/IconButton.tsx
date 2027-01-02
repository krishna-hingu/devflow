import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
  variant?: 'ghost' | 'secondary';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = 'md', variant = 'ghost', className, children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-md transition-colors duration-150 cursor-pointer',
        'active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shrink-0',
        size === 'sm' ? 'h-8 w-8' : 'h-9 w-9',
        variant === 'secondary'
          ? 'bg-bg-elevated text-text-secondary hover:text-text-primary border border-border-default hover:border-border-strong'
          : 'bg-transparent text-text-secondary hover:text-text-primary hover:bg-bg-elevated border border-transparent',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
