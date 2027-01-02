import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode, RefObject } from 'react';
import { Link, useNavigate } from 'react-router';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { Check, ChevronLeft, ChevronRight, Play, Plus, Search, Star } from 'lucide-react';
import type { CatalogHomeResponse, CatalogTitle, MatureLevel, TitleSummary } from '@shared/contract.ts';
import { catalogFacts, catalogMeta } from '@/lib/catalog.ts';
import type { AddToLibrary } from '@/lib/catalog.ts';
import { errorMessage } from '@/lib/api.ts';
import { cn } from '@/lib/cn.ts';
import { artUrl } from '@/lib/format.ts';
import { useDebounced } from '@/lib/hooks.ts';
import { useMature } from '@/lib/mature.ts';
import { useCatalogSuggestions } from '@/lib/queries.ts';
import { Button, buttonClass, IconButton, Spinner } from './Button.tsx';
import { Cover } from './Cover.tsx';
import { askAge } from './MatureDialog.tsx';
import { Skeleton } from './States.tsx';

export const titlePath = (id: number) => `/title/${id}`;
/** A locked title asks the reader's age before it opens. */
const askToOpen = (title: CatalogTitle) => askAge({ level: title.maturity as MatureLevel, name: title.name, to: titlePath(title.id) });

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
      // A cover is 460 pixels wide at most, and in that size the browser often has it already.
      src={artUrl(src, src.includes('/cover/') ? 460 : 1920) ?? undefined}
      alt=""
      // Artwork loaded straight from another site: that site is not told which Komahwa page asked for it.
      referrerPolicy="no-referrer"
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      className={cn('size-full object-cover object-[50%_22%] transition-opacity duration-500 ease-out', loaded ? 'opacity-100' : 'opacity-0')}
    />
  );
}

/** How many covers hang on the wall: four rows of six, or six of four on a narrow screen. */
const WALL_COVERS = 24;

/** A wall of covers as the picture behind words: both popular lists, taken turn about so manga and manhwa mix. Nothing on it can carry a mark, so mature titles are left off. */
export function Wall({ data }: { data: CatalogHomeResponse }) {
  const covers = data.popularManga
    .flatMap((title, index) => [title, data.popularManhwa[index]])
    .filter((title): title is CatalogTitle => Boolean(title?.coverUrl) && title?.maturity === 'general')
    .slice(0, WALL_COVERS);
  return (
    <ul className="wall">
      {covers.map((title) => (
        <li key={title.id}>
          <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} backdrop />
        </li>
      ))}
    </ul>
  );
}

interface PosterProps {
  title: CatalogTitle;
  /** The facts beside the rating, under the name. Defaults to the format. */
  meta?: string;
  inLibrary: boolean;
  onAdd: AddToLibrary;
  eager?: boolean;
}

/**
 * A catalogue title as a poster: the cover and name open its page. With a mouse, an add button
 * appears on the cover; on touch screens that action lives on the title's page instead, because a
 * hidden button on a cover would be pressed by accident.
 */
export function Poster({ title, meta, inLibrary, onAdd, eager }: PosterProps) {
  return (
    <div className="group relative">
      <Link
        to={titlePath(title.id)}
        aria-haspopup={title.locked && 'dialog'}
        onClick={(event) => {
          // Opened in a tab of its own, the title's page does the asking.
          if (!title.locked || event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          askToOpen(title);
        }}
        className="pressable block rounded-cover"
      >
        <Cover
          src={title.coverUrl}
          name={title.name}
          maturity={title.maturity}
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
      ) : title.locked ? null : ( // Opening it asks the reader's age. It is added from its page, after that.
        <button
          type="button"
          aria-label={`Add ${title.name} to your library`}
          title="Add to Library"
          onClick={(event) => onAdd(title, event.currentTarget)}
          className="pressable absolute top-1.5 right-1.5 hidden size-9 place-items-center rounded-full bg-ground/85 text-ink opacity-0 group-hover:opacity-100 hover:bg-ground focus-visible:opacity-100 pointer-fine:grid"
        >
          <Plus aria-hidden="true" className="size-4.5" />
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

/** The search over a title's chapters, on its page and in its library panel. */
export function ChapterSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="relative block">
      <span className="sr-only">Search chapters by number or name</span>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-2" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        // The matches are there already. On a phone this puts the keyboard away, which covers them.
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        enterKeyHint="search"
        placeholder="Search chapters"
        className={searchClass}
      />
    </label>
  );
}

interface SearchBoxProps {
  className?: string;
  defaultValue?: string;
  /** A shorter hint for where the field is narrow. Screen readers get the full label either way. */
  placeholder?: string;
}

/** How many titles are suggested under the search field. */
const SUGGESTIONS = 5;
/** The last row under the suggestions: the way to every result. */
const ALL_RESULTS = { all: true } as const;
type Suggestion = CatalogTitle | typeof ALL_RESULTS;

const suggestionClass = 'flex cursor-default items-center gap-3 rounded-[10px] px-2.5 py-2 outline-none select-none data-highlighted:bg-raised-hover';

/**
 * The catalogue search as it appears outside Browse. Typing a name suggests titles under the
 * field: choosing one opens its page, and Enter or the last row lands on every result in Browse.
 */
export function SearchBox({ className, defaultValue = '', placeholder = 'Search manga and manhwa' }: SearchBoxProps) {
  const navigate = useNavigate();
  const [text, setText] = useState(defaultValue);
  const typed = text.trim();
  // Asked for once the typing pauses: a name costs the catalogue a request or two, not one a letter.
  const wanted = useDebounced(typed, 300);
  const found = useCatalogSuggestions(wanted);
  const titles = typed.length < 2 ? [] : (found.data?.titles.slice(0, SUGGESTIONS) ?? []);
  const items: Suggestion[] = titles.length > 0 ? [...titles, ALL_RESULTS] : [];
  const searching = typed.length >= 2 && (wanted !== typed || found.isFetching);
  // Said in place of the rows when there are none to show yet, or none at all.
  const status =
    typed.length < 2 || titles.length > 0 ? null : searching ? (
      <>
        <Spinner className="size-3.5" />
        Searching…
      </>
    ) : found.isError ? (
      errorMessage(found.error)
    ) : (
      `No title matches “${typed}”.`
    );
  const browse = () => navigate(typed ? `/browse?q=${encodeURIComponent(typed)}` : '/browse');

  return (
    <Autocomplete.Root
      items={items}
      // The catalogue has already done the matching.
      filter={null}
      value={text}
      // Choosing a row goes somewhere. It does not write the row's name into the field.
      onValueChange={(next, details) => {
        if (details.reason !== 'item-press') setText(next);
      }}
      itemToStringValue={(item: Suggestion) => ('all' in item ? typed : item.name)}
    >
      <form
        role="search"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          browse();
        }}
        className={cn('relative', className)}
      >
        <label>
          <span className="sr-only">Search manga and manhwa by name</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-2" />
          <Autocomplete.Input type="search" enterKeyHint="search" placeholder={placeholder} className={searchClass} />
        </label>
      </form>

      <Autocomplete.Portal hidden={items.length === 0 && !status}>
        <Autocomplete.Positioner sideOffset={8} align="start" collisionPadding={12} className="z-50 outline-none">
          {/* It appears at once, with no entrance: it answers typing, and typing should never wait on motion. */}
          <Autocomplete.Popup
            aria-busy={searching || undefined}
            className="max-h-[min(var(--available-height),28rem)] w-[max(var(--anchor-width),22rem)] max-w-[var(--available-width)] overflow-y-auto overscroll-contain rounded-panel border border-line bg-raised p-1.5 shadow-panel outline-none"
          >
            <Autocomplete.Status>{status && <p className="flex items-center gap-2 px-2.5 py-2 text-base text-ink-2">{status}</p>}</Autocomplete.Status>
            <Autocomplete.List>
              {(item: Suggestion) =>
                'all' in item ? (
                  <Autocomplete.Item key="all" value={item} onClick={browse} className={cn(suggestionClass, 'min-h-11 text-base font-semibold')}>
                    <Search aria-hidden="true" className="size-4 shrink-0 text-ink-2" />
                    <span className="truncate">See all results for “{typed}”</span>
                  </Autocomplete.Item>
                ) : (
                  <Autocomplete.Item
                    key={item.id}
                    value={item}
                    onClick={() => (item.locked ? askToOpen(item) : navigate(titlePath(item.id)))}
                    className={suggestionClass}
                  >
                    <Cover src={item.coverUrl} name={item.name} tint={item.coverColor} className="w-9 shrink-0 rounded-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-semibold">{item.name}</span>
                      {/* Found under a name it does not show: that name says why it is here. */}
                      <span className="block truncate text-sm text-ink-2">
                        {[...catalogFacts(item, ['mature']), item.otherName ? `Also called ${item.otherName}` : catalogMeta(item, ['format', 'year', 'status'])].join(' · ')}
                      </span>
                    </span>
                    <Rating score={item.score} className="text-sm" />
                  </Autocomplete.Item>
                )
              }
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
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

const credit = (name: string, href: string) => (
  <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-ink-2 underline decoration-ink-off underline-offset-4 transition-colors duration-150 hover:text-ink">
    {name}
  </a>
);

/** Where the catalogue's information and the chapters come from. The source of explicit manhwa is only named to a reader who chose to see those. */
export function CatalogNote({ className }: { className?: string }) {
  const { level } = useMature();
  return (
    <p className={cn('max-w-[46rem] text-sm leading-relaxed text-ink-3', className)}>
      Names, covers, and summaries come from {credit('AniList', 'https://anilist.co')}, and the other names a title goes by from {credit('MangaBaka', 'https://mangabaka.org')}. Chapters
      come from {credit('Asura Scans', 'https://asurascans.com')}, {credit('Lagoon Scans', 'https://lagoonscans.com')}, {credit('Weeb Central', 'https://weebcentral.com')},{' '}
      {credit('MangaTown', 'https://www.mangatown.com')}
      {level === 'explicit' && <>, {credit('manga18fx', 'https://manga18fx.com')}</>} and {credit('MangaDex', 'https://mangadex.org')}, and the groups that translate them. Komahwa stores
      none of them.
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
  title: CatalogTitle;
  /** The title in the reader's library, when they have it. */
  entry: TitleSummary | undefined;
  onAdd: AddToLibrary;
}

/**
 * The next real step for a catalogue title: add it, or carry on reading.
 * It is the primary button of whatever it sits on: paper-white on a title's stage.
 */
export function LibraryAction({ title, entry, onAdd }: LibraryActionProps) {
  const look = buttonClass({ variant: 'primary', size: 'lg' });
  if (!entry) {
    return (
      <Button variant="primary" size="lg" onClick={(event) => onAdd(title, event.currentTarget)}>
        <Plus aria-hidden="true" className="size-4.5" />
        Add to Library
      </Button>
    );
  }
  // Still on its way in, so there is no chapter to go to yet.
  if (!entry.id) {
    return (
      <Button variant="primary" size="lg" loading>
        <Play aria-hidden="true" className="size-4 fill-current" />
        Start reading
      </Button>
    );
  }
  if (entry.nextChapterId) {
    return (
      <Link to={`/read/${entry.nextChapterId}`} className={look}>
        <Play aria-hidden="true" className="size-4 fill-current" />
        {entry.position ? 'Continue reading' : 'Start reading'}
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
