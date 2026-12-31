import { cn } from '@/lib/cn.ts';

interface PageStripProps {
  /** How many pages (or chapters) there are. */
  total: number;
  /** How many of them are behind the reader. */
  done: number;
  /** Read aloud in place of the ticks, for example "Page 5 of 12". */
  label: string;
  /** Most ticks to draw. Longer runs are scaled down to this many. */
  max?: number;
  className?: string;
}

/**
 * Progress drawn as the thing it measures: one tick per page, lit up to where the reader stopped.
 * Amber by default (the --strip-* values in styles.css).
 * Past `max` pages the ticks stand for equal shares of the chapter instead of single pages.
 */
export function PageStrip({ total, done, label, max = 32, className }: PageStripProps) {
  const ticks = Math.max(1, Math.min(total, max));
  const clamped = Math.max(0, Math.min(done, total));
  let lit = total > 0 ? Math.round((clamped / total) * ticks) : 0;
  if (clamped > 0 && lit === 0) lit = 1;
  if (clamped < total && lit === ticks) lit = ticks - 1;

  return (
    <div role="img" aria-label={label} className={cn('flex h-1.5 w-full gap-[2px]', className)}>
      {Array.from({ length: ticks }, (_, index) => (
        <span key={index} className={cn('h-full min-w-0 flex-1 rounded-full', index < lit ? 'bg-(--strip-on)' : 'bg-(--strip-off)')} />
      ))}
    </div>
  );
}
