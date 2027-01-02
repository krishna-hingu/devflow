import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, id, className, ...props },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      {label && (
        <label htmlFor={textareaId} className="text-xs font-medium text-text-secondary">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        aria-invalid={Boolean(error)}
        className={cn(
          'min-h-[88px] w-full min-w-0 rounded-md border bg-bg-app px-3 py-2 text-sm text-text-primary placeholder:text-text-muted',
          'transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed',
          error
            ? 'border-danger'
            : 'border-border-default hover:border-border-strong focus:border-accent',
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      {!error && hint && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  );
});
