import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Bookmark, Heart, LayoutGrid, List, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { BRIEF_GENRES } from '@shared/contract.ts';
import type { Format, Shelf, ShelfCounts, TitleQuery, TitleSort, TitleSummary } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { cn } from '@/lib/cn.ts';
import { FORMAT_LABEL, MATURITY_LABEL, plural, SHELF_LABEL, SHELVES } from '@/lib/format.ts';
import { useDebounced, useDocumentTitle, useMediaQuery } from '@/lib/hooks.ts';
import { useTitles } from '@/lib/queries.ts';
import { usePrefs } from '@/lib/store.ts';
import { Button, buttonClass, IconButton } from '@/components/Button.tsx';
import { searchClass } from '@/components/Catalog.tsx';
import { Cover } from '@/components/Cover.tsx';
import { SelectControl } from '@/components/Field.tsx';
import { InspectorDrawer } from '@/components/Overlays.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/States.tsx';
import { TitleInspector } from './TitleInspector.tsx';

const SORT_LABEL: Record<TitleSort, string> = {
  recent: 'Recently read',
  added: 'Recently added',
  name: 'Name, A to Z',
  rating: 'Your rating',
  progress: 'Progress',
};

const isShelf = (value: string | null): value is Shelf => value !== null && (SHELVES as string[]).includes(value);
const isFormat = (value: string | null): value is Format => value === 'MANGA' || value === 'MANHWA';
const isSort = (value: string | null): value is TitleSort => value !== null && value in SORT_LABEL;

export function Library() {
  useDocumentTitle('Library');
  const [params, setParams] = useSearchParams();
  const view = usePrefs((state) => state.libraryView);
  const setView = usePrefs((state) => state.setLibraryView);
  // From 1280px there is room to keep the inspector beside the grid; below that it overlays.
  const docked = useMediaQuery('(min-width: 80rem)');

  const shelfParam = params.get('shelf');
  const format = params.get('format');
  const genre = params.get('genre');
  const sort = params.get('sort');
  const q = params.get('q') ?? '';
  const selectedId = params.get('title');

  const [search, setSearch] = useState(q);
  const settledSearch = useDebounced(search.trim(), 250);

  /** Changes some URL parameters and keeps the rest. Null removes a parameter. */
  const update = (changes: Record<string, string | null>, replace = false) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace },
    );
  };

  // Typing filters the grid without adding a history entry per keystroke.
  useEffect(() => {
    if (settledSearch !== q) update({ q: settledSearch || null }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settledSearch]);

  // Back and forward change the URL under us; the box follows.
  useEffect(() => {
    setSearch(q);
  }, [q]);

  const query: TitleQuery = {};
  if (isShelf(shelfParam)) query.shelf = shelfParam;
  if (shelfParam === 'favorites') query.favorite = '1';
  if (isFormat(format)) query.format = format;
  if (genre) query.genre = genre;
  if (q) query.q = q;
  if (isSort(sort) && sort !== 'recent') query.sort = sort;

  const titles = useTitles(query);
  const filtered = Boolean(query.format || query.genre || query.q);
  // Phones keep format, genre, and sort behind one button, so the covers start higher up.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = [Boolean(query.format), Boolean(query.genre), Boolean(query.sort)].filter(Boolean).length;
  const select = (id: string | null) => update({ title: id });

  // The overlay keeps showing the last title while it slides away.
  const lastSelected = useRef(selectedId);
  if (selectedId) lastSelected.current = selectedId;
  const shownId = selectedId ?? lastSelected.current;

  return (
    <div className={cn(docked && selectedId && 'pr-[26rem]')}>
      <Page className="flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="display text-3xl sm:text-4xl">Library</h1>
          <div className="flex flex-wrap gap-3">
            {/* On a phone the two do not fit side by side, so this one keeps only its icon. */}
            <Link to="/bookmarks" className={buttonClass({ className: 'max-sm:px-3.5' })}>
              <Bookmark aria-hidden="true" className="size-4" />
              <span className="max-sm:sr-only">Bookmarks</span>
            </Link>
            {/* Neutral here: with a title open, "Continue reading" is the one amber button on screen. */}
            <Link to="/browse" className={buttonClass()}>
              <Plus aria-hidden="true" className="size-4" />
              Add from the catalogue
            </Link>
          </div>
        </header>

        <ShelfTabs counts={titles.data?.counts} active={shelfParam} params={params} />

        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1 basis-full sm:basis-56">
            <span className="sr-only">Search your library</span>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-2" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, author, genre, or tag"
              className={searchClass}
            />
          </label>
          <Button className="sm:hidden" aria-expanded={filtersOpen} aria-controls="library-filters" onClick={() => setFiltersOpen((open) => !open)}>
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Filters
            {activeFilters > 0 && (
              <>
                <span aria-hidden="true" className="tabular text-accent">
                  {activeFilters}
                </span>
                <span className="sr-only">, {activeFilters} in use</span>
              </>
            )}
          </Button>
          <div id="library-filters" className={cn('order-last basis-full flex-wrap gap-3 sm:order-none sm:contents', filtersOpen ? 'flex' : 'hidden')}>
            <div className="w-[calc(50%-0.375rem)] sm:w-36">
              <SelectControl aria-label="Format" value={isFormat(format) ? format : ''} onChange={(event) => update({ format: event.target.value || null })}>
                <option value="">All formats</option>
                <option value="MANGA">Manga</option>
                <option value="MANHWA">Manhwa</option>
              </SelectControl>
            </div>
            <div className="w-[calc(50%-0.375rem)] sm:w-40">
              <SelectControl aria-label="Genre" value={genre ?? ''} onChange={(event) => update({ genre: event.target.value || null })}>
                <option value="">All genres</option>
                {BRIEF_GENRES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </SelectControl>
            </div>
            <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
              <SelectControl aria-label="Sort by" value={isSort(sort) ? sort : 'recent'} onChange={(event) => update({ sort: event.target.value === 'recent' ? null : event.target.value })}>
                {(Object.keys(SORT_LABEL) as TitleSort[]).map((key) => (
                  <option key={key} value={key}>
                    {SORT_LABEL[key]}
                  </option>
                ))}
              </SelectControl>
            </div>
          </div>
          <div role="group" aria-label="View" className="ml-auto flex gap-1">
            <IconButton label="Grid view" active={view === 'grid'} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
              <LayoutGrid className="size-5" />
            </IconButton>
            <IconButton label="List view" active={view === 'list'} aria-pressed={view === 'list'} onClick={() => setView('list')}>
              <List className="size-5" />
            </IconButton>
          </div>
        </div>

        {titles.isPending ? (
          <GridSkeleton />
        ) : titles.isError ? (
          <ErrorState error={titles.error} onRetry={() => void titles.refetch()} />
        ) : titles.data.titles.length === 0 ? (
          <NoTitles
            libraryEmpty={titles.data.counts.all === 0}
            filtered={filtered}
            shelf={shelfParam}
            onClear={() => {
              setSearch('');
              update({ q: null, format: null, genre: null });
            }}
          />
        ) : view === 'grid' ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(9.25rem,1fr))] sm:gap-x-5">
            {titles.data.titles.map((title) => (
              <li key={title.id}>
                <GridCard title={title} selected={title.id === selectedId} onSelect={() => select(title.id === selectedId ? null : title.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <TitleList titles={titles.data.titles} selectedId={selectedId} onSelect={(id) => select(id === selectedId ? null : id)} />
        )}
      </Page>

      {docked ? (
        selectedId && (
          <aside aria-label="Title details" className="dock fixed top-[4.25rem] right-0 bottom-0 z-20 w-[26rem] overflow-y-auto overscroll-contain border-l border-line-soft bg-layer">
            <TitleInspector key={selectedId} id={selectedId} onClose={() => select(null)} showClose />
          </aside>
        )
      ) : (
        <InspectorDrawer open={selectedId !== null} onOpenChange={(open) => !open && select(null)} title="Title details">
          {shownId && <TitleInspector key={shownId} id={shownId} onClose={() => select(null)} showClose={false} />}
        </InspectorDrawer>
      )}
    </div>
  );
}

interface ShelfTabsProps {
  counts: ShelfCounts | undefined;
  active: string | null;
  params: URLSearchParams;
}

function ShelfTabs({ counts, active, params }: ShelfTabsProps) {
  const tabs: { key: string | null; label: string; count: number | undefined }[] = [
    { key: null, label: 'All', count: counts?.all },
    ...SHELVES.map((shelf) => ({ key: shelf as string, label: SHELF_LABEL[shelf], count: counts?.[shelf] })),
    { key: 'favorites', label: 'Favorites', count: counts?.favorites },
  ];
  const hrefFor = (key: string | null) => {
    const next = new URLSearchParams(params);
    if (key) next.set('shelf', key);
    else next.delete('shelf');
    const text = next.toString();
    return text ? `/library?${text}` : '/library';
  };
  const current = tabs.some((tab) => tab.key === active) ? active : null;

  // When the shelves do not fit, the row fades at the side that has more, and the open shelf stays in view.
  const scroller = useRef<HTMLElement>(null);
  const activeTab = useRef<HTMLAnchorElement>(null);
  const edges = useScrollEdges(scroller);
  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [current]);
  const side = (faded: boolean) => (faded ? 'transparent' : '#000');
  const mask =
    edges.start || edges.end
      ? `linear-gradient(to right, ${side(edges.start)} 0, #000 2.5rem, #000 calc(100% - 2.5rem), ${side(edges.end)} 100%)`
      : undefined;

  return (
    <nav
      ref={scroller}
      aria-label="Shelves"
      className="shelf-scroll -mx-4 border-b border-line-soft px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      <ul className="flex w-max gap-1">
        {tabs.map((tab) => {
          const on = tab.key === current;
          return (
            <li key={tab.key ?? 'all'}>
              <Link
                ref={on ? activeTab : undefined}
                to={hrefFor(tab.key)}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  '-mb-px flex h-11 items-center gap-2 border-b-2 px-3 text-base font-semibold whitespace-nowrap transition-colors duration-150',
                  on ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink',
                )}
              >
                {tab.label}
                {/* The slot is reserved while counts load, so tabs do not nudge sideways. */}
                <span className="tabular min-w-[1ch] text-sm font-semibold text-ink-3">{tab.count ?? ''}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Which ends of a sideways scroller still have content off screen. */
function useScrollEdges(ref: RefObject<HTMLElement | null>): { start: boolean; end: boolean } {
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const start = node.scrollLeft > 4;
      const end = node.scrollLeft + node.clientWidth < node.scrollWidth - 4;
      setEdges((previous) => (previous.start === start && previous.end === end ? previous : { start, end }));
    };
    measure();
    node.addEventListener('scroll', measure, { passive: true });
    // The row's content grows when the counts arrive, so its inner list is watched too.
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => {
      node.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [ref]);
  return edges;
}

function chaptersLine(title: TitleSummary): string {
  if (title.chapterCount === 0) return 'No chapters yet';
  return `${title.chaptersRead} of ${plural(title.chapterCount, 'chapter')} read`;
}

interface CardProps {
  title: TitleSummary;
  selected: boolean;
  onSelect: () => void;
}

function GridCard({ title, selected, onSelect }: CardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      // One clear name instead of the cover, label, and strip read out one after another.
      aria-label={[title.name, MATURITY_LABEL[title.maturity], chaptersLine(title), title.favorite && 'Favorite', title.isSample && 'Sample title'].filter(Boolean).join('. ')}
      className="pressable group flex h-full w-full flex-col rounded-cover text-left"
    >
      <div className={cn('relative rounded-cover outline-2 outline-offset-2', selected ? 'outline-accent' : 'outline-transparent')}>
        <Cover src={title.coverUrl} name={title.name} maturity={title.maturity} isSample={title.isSample} className="transition-[filter] duration-150 group-hover:brightness-110" />
        {title.favorite && (
          <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-ground/85" title="Favorite">
            <Heart aria-label="Favorite" className="size-3.5 fill-ink text-ink" />
          </span>
        )}
      </div>
      <p className="mt-2.5 line-clamp-2 text-sm leading-snug font-semibold">{title.name}</p>
      {/* Pinned to the foot of the card, so the strips of one row line up whatever the name lengths. */}
      <p className="tabular mt-auto truncate pt-0.5 text-xs text-ink-3">{chaptersLine(title)}</p>
      {title.chapterCount > 0 && (
        <PageStrip className="mt-2 h-1" max={20} total={title.chapterCount} done={title.chaptersRead} label={chaptersLine(title)} />
      )}
    </button>
  );
}

interface ListProps {
  titles: TitleSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

function TitleList({ titles, selectedId, onSelect }: ListProps) {
  const columns = 'grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-4 sm:grid-cols-[2.5rem_minmax(0,2fr)_minmax(0,1fr)_8.5rem_4.5rem]';
  return (
    <div>
      <div aria-hidden="true" className={cn(columns, 'hidden border-b border-line-soft px-2 pb-2 text-sm font-semibold text-ink-3 sm:grid')}>
        <span />
        <span>Title</span>
        <span>Shelf</span>
        <span>Chapters read</span>
        <span className="text-right">Rating</span>
      </div>
      <ul>
        {titles.map((title) => {
          const selected = title.id === selectedId;
          return (
            <li key={title.id}>
              <button
                type="button"
                onClick={() => onSelect(title.id)}
                aria-pressed={selected}
                className={cn(columns, 'pressable w-full rounded-control px-2 py-2 text-left', selected ? 'bg-raised' : 'hover:bg-layer')}
              >
                <Cover src={title.coverUrl} name={title.name} className="rounded-sm" />
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-base font-semibold">{title.name}</span>
                    {title.favorite && <Heart aria-label="Favorite" className="size-3.5 shrink-0 fill-ink text-ink" />}
                  </span>
                  <span className="block truncate text-sm text-ink-2">
                    {[MATURITY_LABEL[title.maturity], FORMAT_LABEL[title.format], title.author, title.isSample ? 'Sample' : null].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="hidden truncate text-sm text-ink-2 sm:block">{SHELF_LABEL[title.shelf]}</span>
                <span className="tabular hidden text-sm text-ink-2 sm:block">
                  {title.chapterCount === 0 ? 'None yet' : `${title.chaptersRead} of ${title.chapterCount}`}
                </span>
                <span className="tabular text-right text-sm text-ink-2">{title.rating === null ? 'Unrated' : `${title.rating} / 10`}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface NoTitlesProps {
  libraryEmpty: boolean;
  filtered: boolean;
  shelf: string | null;
  onClear: () => void;
}

function NoTitles({ libraryEmpty, filtered, shelf, onClear }: NoTitlesProps) {
  if (libraryEmpty) {
    return (
      <EmptyState
        title="Nothing in your library yet"
        actions={
          <Link to="/browse" className={buttonClass({ variant: 'primary' })}>
            Browse the catalogue
          </Link>
        }
      >
        <p>Find a series in the catalogue and add it. Its chapters come with it whenever a chapter source has them.</p>
      </EmptyState>
    );
  }
  if (filtered) {
    return (
      <EmptyState title="No titles match these filters" actions={<Button onClick={onClear}>Clear search and filters</Button>}>
        <p>Try a shorter search, or remove the format or genre filter.</p>
      </EmptyState>
    );
  }
  const shelfName = isShelf(shelf) ? SHELF_LABEL[shelf] : 'Favorites';
  return (
    <EmptyState
      title={`Nothing on "${shelfName}" yet`}
      actions={
        <Link to="/library" className={buttonClass()}>
          Show all titles
        </Link>
      }
    >
      <p>
        {shelf === 'favorites'
          ? 'Open a title and press the heart to keep it here.'
          : 'Open a title and change its shelf to move it here.'}
      </p>
    </EmptyState>
  );
}

function GridSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your library" className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(9.25rem,1fr))] sm:gap-x-5">
      {Array.from({ length: 12 }, (_, index) => (
        <div key={index}>
          <Skeleton className="aspect-[2/3]" />
          <Skeleton className="mt-2.5 h-4 w-4/5 rounded-md" />
          <Skeleton className="mt-1.5 h-3 w-1/2 rounded-md" />
        </div>
      ))}
    </div>
  );
}
