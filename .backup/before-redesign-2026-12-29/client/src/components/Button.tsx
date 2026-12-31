import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn.ts';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

// A disabled primary button goes neutral: lime is for things that can be pressed.
// While loading it stays lime, because the action is under way.
const VARIANT: Record<Variant, string> = {
  primary:
    'bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-press disabled:not-aria-busy:bg-raised disabled:not-aria-busy:text-ink-off',
  secondary: 'border border-line bg-raised text-ink hover:bg-raised-hover disabled:not-aria-busy:opacity-45',
  ghost: 'text-ink-2 hover:bg-raised hover:text-ink disabled:not-aria-busy:opacity-45',
  danger: 'border border-danger/40 bg-danger-wash text-danger hover:bg-danger/25 disabled:not-aria-busy:opacity-45',
};

// Heights grow to 44px on touch screens so the target stays comfortable.
const SIZE: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-base md:h-10',
  lg: 'h-12 px-5 text-md',
};

interface StyleOptions {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  className?: string;
}

/** The button look, for anything that must look like a button without being one (links). */
export function buttonClass({ variant = 'secondary', size = 'md', block = false, className }: StyleOptions = {}): string {
  return cn(
    'pressable relative inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold whitespace-nowrap select-none',
    'disabled:cursor-not-allowed',
    VARIANT[variant],
    SIZE[size],
    block && 'w-full',
    className,
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-4 rounded-full border-2 border-current border-r-transparent', className)}
      style={{ animation: 'spin 700ms linear infinite' }}
    />
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleOptions {
  /** Shows a spinner and blocks repeat presses. The label keeps its width, so nothing shifts. */
  loading?: boolean;
  children: ReactNode;
}

export function Button({ variant, size, block, className, loading = false, disabled, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, block, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className={cn('inline-flex items-center gap-2', loading && 'invisible')}>{children}</span>
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner />
        </span>
      )}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Names the action for screen readers and the tooltip. */
  label: string;
  active?: boolean;
  children: ReactNode;
}

export function IconButton({ label, active = false, className, children, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'pressable grid size-11 shrink-0 place-items-center rounded-control md:size-10',
        'disabled:cursor-not-allowed disabled:opacity-45',
        active ? 'bg-raised text-accent' : 'text-ink-2 hover:bg-raised hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
