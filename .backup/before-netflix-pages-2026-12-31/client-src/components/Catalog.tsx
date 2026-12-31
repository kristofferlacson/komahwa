import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode, RefObject } from 'react';
import { Link, useNavigate } from 'react-router';
import { Check, ChevronLeft, ChevronRight, Plus, Search, Star } from 'lucide-react';
import type { CatalogTitle, TitleSummary } from '@shared/contract.ts';
import { catalogMeta } from '@/lib/catalog.ts';
import type { AddToLibrary } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { Button, buttonClass, IconButton, Spinner } from './Button.tsx';
import { Cover } from './Cover.tsx';
import { Skeleton } from './States.tsx';

export const titlePath = (id: number) => `/title/${id}`;

/**
 * How readers rate a title, out of 10, beside one amber star. The same mark everywhere a score is
 * shown, so it is found at a glance. Shows nothing when too few people have rated the title.
 */
export function Rating({ score, className }: { score: number | null; className?: string }) {
  if (!score) return null;
  return (
    <span className={cn('tabular inline-flex items-center gap-1 font-semibold whitespace-nowrap text-ink', className)}>
      <Star aria-hidden="true" className="size-[1em] fill-accent text-accent" />
      <span className="sr-only">Rated </span>
      {(score / 10).toFixed(1)}
      <span className="sr-only"> out of 10</span>
    </span>
  );
}

/** One picture, cropped wide, behind a title's words (inside an `.art` frame). Decorative: the name is always in text. */
export function Art({ src }: { src: string | null }) {
  const [loaded, setLoaded] = useState(false);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      // Catalogue artwork lives on another site. It is not told which PANEL page asked for it.
      referrerPolicy="no-referrer"
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      className={cn('size-full object-cover object-[50%_22%] transition-opacity duration-500 ease-out', loaded ? 'opacity-100' : 'opacity-0')}
    />
  );
}

interface PosterProps {
  title: CatalogTitle;
  /** The facts beside the rating, under the name. Defaults to the format. */
  meta?: string;
  inLibrary: boolean;
  adding: boolean;
  onAdd: AddToLibrary;
  eager?: boolean;
}

/**
 * A catalogue title as a poster: the cover and name open its page. With a mouse, an add button
 * appears on the cover; on touch screens that action lives on the title's page instead, because a
 * hidden button on a cover would be pressed by accident.
 */
export function Poster({ title, meta, inLibrary, adding, onAdd, eager }: PosterProps) {
  return (
    <div className="group relative">
      <Link to={titlePath(title.id)} className="pressable block rounded-cover">
        <Cover
          src={title.coverUrl}
          name={title.name}
          tint={title.coverColor}
          eager={eager}
          className="transition-[filter] duration-150 group-hover:brightness-110"
        />
        <p className="mt-2.5 line-clamp-2 text-sm leading-snug font-semibold">{title.name}</p>
        <p className="tabular mt-1 flex items-center gap-2 text-xs text-ink-3">
          <Rating score={title.score} />
          <span className="truncate">{meta ?? catalogMeta(title, ['format'])}</span>
        </p>
      </Link>

      {inLibrary ? (
        <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-sm bg-ground/85 py-0.5 pr-1.5 pl-1 text-xs font-semibold text-ink">
          <Check aria-hidden="true" className="size-3.5" />
          In library
        </span>
      ) : (
        <button
          type="button"
          aria-label={`Add ${title.name} to your library`}
          title="Add to Library"
          disabled={adding}
          onClick={(event) => onAdd(title, event.currentTarget)}
          className={cn(
            'pressable absolute top-1.5 right-1.5 hidden size-9 place-items-center rounded-full bg-ground/85 text-ink pointer-fine:grid',
            'opacity-0 group-hover:opacity-100 hover:bg-ground focus-visible:opacity-100',
            adding && 'opacity-100',
          )}
        >
          {adding ? <Spinner /> : <Plus aria-hidden="true" className="size-4.5" />}
        </button>
      )}
    </div>
  );
}

/** Placeholder with a poster's exact footprint, so nothing moves when the covers arrive. */
export function PosterSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="aspect-[2/3]" />
      <Skeleton className="mt-2.5 h-4 w-4/5 rounded-md" />
      <Skeleton className="mt-2.5 h-3 w-1/2 rounded-md" />
    </div>
  );
}

export interface ShelfScroll {
  ref: RefObject<HTMLUListElement | null>;
  atStart: boolean;
  atEnd: boolean;
  /** Re-reads where the shelf is scrolled to. */
  measure: () => void;
  /** Moves most of a screenful back (-1) or forward (1). */
  step: (direction: 1 | -1) => void;
}

/** Tracks a sideways shelf, so its arrow buttons know when there is nothing more that way. */
export function useShelfScroll(): ShelfScroll {
  const ref = useRef<HTMLUListElement | null>(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: false });

  const measure = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    const atStart = node.scrollLeft <= 1;
    const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
    setEdges((previous) => (previous.atStart === atStart && previous.atEnd === atEnd ? previous : { atStart, atEnd }));
  }, []);

  const step = useCallback((direction: 1 | -1) => {
    const node = ref.current;
    if (!node) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' });
  }, []);

  return { ref, ...edges, measure, step };
}

/** Back and forward for a shelf. A mouse wheel cannot scroll sideways, so pointer users get buttons. */
export function ShelfArrows({ shelf }: { shelf: ShelfScroll }) {
  return (
    <div className="hidden gap-1 pointer-fine:flex">
      <IconButton label="Scroll back" disabled={shelf.atStart} onClick={() => shelf.step(-1)}>
        <ChevronLeft className="size-5" />
      </IconButton>
      <IconButton label="Scroll forward" disabled={shelf.atEnd} onClick={() => shelf.step(1)}>
        <ChevronRight className="size-5" />
      </IconButton>
    </div>
  );
}

interface PosterShelfProps {
  children: ReactNode;
  label: string;
  /** Pass the result of useShelfScroll to drive ShelfArrows from this shelf. */
  shelf?: ShelfScroll;
  className?: string;
}

/** A row of posters that scrolls sideways, starts on the page margin and ends on a cut cover. */
export function PosterShelf({ children, label, shelf, className }: PosterShelfProps) {
  const ref = shelf?.ref;
  const measure = shelf?.measure;
  useEffect(() => {
    const node = ref?.current;
    if (!node || !measure) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, measure]);

  return (
    // The widths, gaps and margins live in the .shelf class, which sizes the covers to the page.
    <ul ref={ref} onScroll={measure} aria-label={label} className={cn('shelf shelf-scroll pb-1', className)}>
      {children}
    </ul>
  );
}

/** The search field's look, shared with Browse. A pill, like everything else that is pressed or typed into at the top of a screen. */
export const searchClass =
  'h-11 w-full rounded-full border border-transparent bg-raised pr-4 pl-10 text-md text-ink transition-[border-color,background-color] duration-150 hover:bg-raised-hover focus:border-accent md:h-10 md:text-base';

interface SearchBoxProps {
  className?: string;
  defaultValue?: string;
}

/** The catalogue search as it appears outside Browse: type a name, land on the results. */
export function SearchBox({ className, defaultValue = '' }: SearchBoxProps) {
  const navigate = useNavigate();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('q') ?? '').trim();
    navigate(text ? `/browse?q=${encodeURIComponent(text)}` : '/browse');
  };
  return (
    <form role="search" onSubmit={submit} className={cn('relative', className)}>
      <label>
        <span className="sr-only">Search manga and manhwa by name</span>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-2" />
        <input
          type="search"
          name="q"
          defaultValue={defaultValue}
          enterKeyHint="search"
          placeholder="Search manga and manhwa"
          className={searchClass}
        />
      </label>
    </form>
  );
}

/**
 * Facts in a row with a dot between them, for lines that may wrap. Each dot belongs to the fact
 * after it and sits in a margin that the line's left edge clips, so no line ever starts or ends
 * on a dot. The margin is as wide as " · " set as plain text, so wrapped and unwrapped lines match.
 */
export function FactLine({ facts, className }: { facts: (Fact | null | false | undefined)[]; className?: string }) {
  const shown = facts.filter((fact): fact is Fact => Boolean(fact)).map((fact) => (typeof fact === 'string' ? { text: fact } : fact));
  if (shown.length === 0) return null;
  return (
    <p className={cn('overflow-hidden', className)}>
      <span className="-ml-[0.64em] flex flex-wrap">
        {shown.map((fact, index) => (
          <span key={index} className={cn("before:inline-block before:w-[0.64em] before:text-center before:content-['·']", fact.className)}>
            {fact.text}
          </span>
        ))}
      </span>
    </p>
  );
}

/** A fact for a FactLine. The class is for the rare fact that steps aside on the narrowest screens. */
type Fact = string | { text: string; className?: string };

/** Where the catalogue's information and the chapters come from. */
export function CatalogNote({ className }: { className?: string }) {
  return (
    <p className={cn('max-w-[46rem] text-sm leading-relaxed text-ink-3', className)}>
      Names, covers, and summaries come from{' '}
      <a
        href="https://anilist.co"
        target="_blank"
        rel="noreferrer"
        className="font-semibold text-ink-2 underline decoration-ink-off underline-offset-4 transition-colors duration-150 hover:text-ink"
      >
        AniList
      </a>
. Chapters come from{' '}
      <a
        href="https://asurascans.com"
        target="_blank"
        rel="noreferrer"
        className="font-semibold text-ink-2 underline decoration-ink-off underline-offset-4 transition-colors duration-150 hover:text-ink"
      >
        Asura Scans
      </a>{' '}
      and{' '}
      <a
        href="https://mangadex.org"
        target="_blank"
        rel="noreferrer"
        className="font-semibold text-ink-2 underline decoration-ink-off underline-offset-4 transition-colors duration-150 hover:text-ink"
      >
        MangaDex
      </a>
      , and the groups that translate them. PANEL stores none of them.
    </p>
  );
}

interface PillChoiceProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}

/** A few exclusive choices as pills. The chosen one carries the amber outline. */
export function PillChoice<T extends string>({ label, value, options, onChange, className }: PillChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={pillClass(on)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export const pillClass = (on: boolean) =>
  cn(
    'pressable h-10 shrink-0 rounded-full border px-4 text-base font-semibold whitespace-nowrap md:h-9',
    on ? 'border-accent bg-accent-wash text-accent' : 'border-line text-ink-2 hover:border-ink-off hover:text-ink',
  );

interface LibraryActionProps {
  title: Pick<CatalogTitle, 'id' | 'name'>;
  /** The reader's own copy of this title, when they have one. */
  entry: Pick<TitleSummary, 'id' | 'chapterCount' | 'position'> | null | undefined;
  adding: boolean;
  onAdd: AddToLibrary;
  block?: boolean;
}

/**
 * The next real step for a catalogue title: add it, or carry on reading.
 * It is the primary button of whatever it sits on: paper-white on a title's stage.
 */
export function LibraryAction({ title, entry, adding, onAdd, block }: LibraryActionProps) {
  const look = buttonClass({ variant: 'primary', size: 'lg', block });
  if (!entry) {
    return (
      <Button variant="primary" size="lg" block={block} loading={adding} onClick={(event) => onAdd(title, event.currentTarget)}>
        <Plus aria-hidden="true" className="size-4.5" />
        Add to Library
      </Button>
    );
  }
  if (entry.position) {
    return (
      <Link to={`/read/${entry.position.chapterId}`} className={look}>
        Continue reading
      </Link>
    );
  }
  if (entry.chapterCount > 0) {
    return (
      <Link to={`/titles/${entry.id}/read`} className={look}>
        Start reading
      </Link>
    );
  }
  // In the library with nothing to read yet: the title's own panel is the place to go.
  return (
    <Link to={`/library?title=${entry.id}`} className={look}>
      Open in library
    </Link>
  );
}
