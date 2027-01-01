import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn.ts';

// 16px text on phones stops iOS from zooming the page when a field takes focus.
const CONTROL =
  'w-full rounded-control border border-line bg-layer px-3 text-md text-ink md:text-base ' +
  'transition-[border-color,background-color] duration-150 ' +
  'hover:border-ink-off focus:border-accent ' +
  'disabled:cursor-not-allowed disabled:opacity-50 ' +
  'aria-invalid:border-danger';

interface FrameProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

function Frame({ id, label, hint, error, optional, className, children }: FrameProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm font-semibold text-ink">
        {label}
        {optional && <span className="font-medium text-ink-3">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

interface CommonProps {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  frameClassName?: string;
}

export function TextField({ label, hint, error, optional, frameClassName, className, id, ...rest }: CommonProps & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Frame id={fieldId} label={label} hint={hint} error={error} optional={optional} className={frameClassName}>
      <input
        id={fieldId}
        className={cn(CONTROL, 'h-11 md:h-10', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        {...rest}
      />
    </Frame>
  );
}

export function TextArea({ label, hint, error, optional, frameClassName, className, id, ...rest }: CommonProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Frame id={fieldId} label={label} hint={hint} error={error} optional={optional} className={frameClassName}>
      <textarea
        id={fieldId}
        className={cn(CONTROL, 'min-h-24 resize-y py-2.5 leading-relaxed', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        {...rest}
      />
    </Frame>
  );
}

/** A bare select with our arrow, for toolbars where the label is visually hidden. */
export function SelectControl({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative inline-flex w-full">
      <select className={cn(CONTROL, 'h-11 cursor-pointer pr-9 md:h-10', className)} {...rest}>
        {children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-2" />
    </span>
  );
}

export function SelectField({ label, hint, error, optional, frameClassName, id, children, ...rest }: CommonProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Frame id={fieldId} label={label} hint={hint} error={error} optional={optional} className={frameClassName}>
      <SelectControl id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={describedBy(fieldId, hint, error)} {...rest}>
        {children}
      </SelectControl>
    </Frame>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  hint?: string;
}

/** Two or three mutually exclusive choices shown side by side. */
export function Segmented<T extends string>({ label, value, options, onChange, hint }: SegmentedProps<T>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-sm font-semibold text-ink">
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="grid auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-1 rounded-control border border-line bg-layer p-1">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                'pressable h-9 rounded-[9px] px-3 text-base font-semibold md:h-8',
                // Amber text on a raised chip: a selection, not a second primary button beside the submit.
                selected ? 'bg-raised text-accent' : 'text-ink-2 hover:bg-raised hover:text-ink',
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {hint && <p className="text-sm text-ink-3">{hint}</p>}
    </div>
  );
}

interface ChipGroupProps {
  label: string;
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
  optional?: boolean;
}

/** Multi-select as toggle chips, for short fixed lists such as genres. */
export function ChipGroup({ label, options, selected, onChange, optional }: ChipGroupProps) {
  const id = useId();
  const toggle = (option: string) =>
    onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
  return (
    <div className="flex flex-col gap-2">
      <span id={id} className="flex items-baseline justify-between gap-2 text-sm font-semibold text-ink">
        {label}
        {optional && <span className="font-medium text-ink-3">Optional</span>}
      </span>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const on = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(option)}
              className={cn(
                'pressable h-9 rounded-full border px-3 text-sm font-semibold md:h-8',
                on ? 'border-accent bg-accent-wash text-accent' : 'border-line text-ink-2 hover:border-ink-off hover:text-ink',
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
