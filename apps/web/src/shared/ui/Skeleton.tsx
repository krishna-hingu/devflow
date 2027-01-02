import { cn } from '../lib/cn';

export interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('rounded-md bg-bg-elevated/90 border border-border-default/60', className)}
    />
  );
}
