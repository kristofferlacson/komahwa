import type { ReactNode } from 'react';
import { cn } from '@/lib/cn.ts';
import { errorMessage } from '@/lib/api.ts';
import { Button } from './Button.tsx';

interface EmptyStateProps {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  /** Set when this message is all the screen shows, so the screen still has a main heading. */
  pageHeading?: boolean;
  className?: string;
}

/** An empty screen that says what belongs here and how to put it there. */
export function EmptyState({ title, children, actions, pageHeading = false, className }: EmptyStateProps) {
  const Heading = pageHeading ? 'h1' : 'h2';
  return (
    // Alone on a screen the message is the page: it is set like a headline, and the page places it.
    <div className={cn('max-w-[34rem]', pageHeading ? 'rise pb-4' : 'py-10', className)}>
      <Heading className={pageHeading ? 'display text-3xl text-balance sm:text-4xl' : 'text-xl font-title'}>{title}</Heading>
      <div className={cn('space-y-2 text-md leading-relaxed text-ink-2', pageHeading ? 'mt-4' : 'mt-2')}>{children}</div>
      {actions && <div className={cn('flex flex-wrap gap-3', pageHeading ? 'mt-8' : 'mt-6')}>{actions}</div>}
    </div>
  );
}

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ error, onRetry, className }: ErrorStateProps) {
  return (
    <div role="alert" className={cn('max-w-[34rem] py-10', className)}>
      <h2 className="text-xl font-title">This did not load</h2>
      <p className="mt-2 text-md leading-relaxed text-ink-2">{errorMessage(error)}</p>
      {onRetry && (
        <div className="mt-6">
          <Button onClick={onRetry}>Try again</Button>
        </div>
      )}
    </div>
  );
}

/** A message inside a form or panel: something failed and here is what to do. */
export function InlineError({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn('rounded-control border border-danger/40 bg-danger-wash px-3 py-2.5 text-base text-danger', className)}>
      {children}
    </p>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('skeleton', className)} />;
}

/** The name with its mark, a K made of three panels. The name's second half takes the house colour, as the mark's tall strip does. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[0.4em] font-black tracking-[-0.02em] text-ink', className)}>
      <img src="/mark.svg" alt="" width="18" height="20" className="h-[1.05em] w-auto" />
      <span>
        KOMA<span className="text-accent">HWA</span>
      </span>
    </span>
  );
}
