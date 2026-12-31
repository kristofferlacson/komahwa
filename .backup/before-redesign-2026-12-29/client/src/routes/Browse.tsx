import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search, SlidersHorizontal } from 'lucide-react';
import { CATALOG_GENRES } from '@shared/contract.ts';
import type { CatalogQuery, CatalogSort, CatalogStatus, CatalogTitle, Format } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { catalogMeta, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { plural } from '@/lib/format.ts';
import { useDebounced, useDocumentTitle } from '@/lib/hooks.ts';
import { useCatalogTitles } from '@/lib/queries.ts';
import { Button } from '@/components/Button.tsx';
import { CatalogNote, PillChoice, pillClass, Poster, PosterSkeleton } from '@/components/Catalog.tsx';
import { SelectControl } from '@/components/Field.tsx';
import { EmptyState, ErrorState } from '@/components/States.tsx';

const SORT_LABEL: Record<CatalogSort, string> = {
  popular: 'Most popular',
  trending: 'Trending',
  rating: 'Top rated',
  newest: 'Newest',
  name: 'Name, A to Z',
};
const STATUS_LABEL: Record<CatalogStatus, string> = { ONGOING: 'Ongoing', COMPLETED: 'Completed', HIATUS: 'On hiatus' };

const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 1979 }, (_, index) => String(THIS_YEAR - index));

const isFormat = (value: string | null): value is Format => value === 'MANGA' || value === 'MANHWA';
const isSort = (value: string | null): value is CatalogSort => value !== null && value in SORT_LABEL;
const isStatus = (value: string | null): value is CatalogStatus => value !== null && value in STATUS_LABEL;
const isGenre = (value: string | null): value is (typeof CATALOG_GENRES)[number] =>
  value !== null && (CATALOG_GENRES as readonly string[]).includes(value);
const isYear = (value: string | null): value is string => value !== null && YEARS.includes(value);

const gridClass = 'grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(9.25rem,1fr))] sm:gap-x-5';

/** The whole catalogue, searchable and filterable. Every choice lives in the address, so a view can be shared or revisited. */
export function Browse() {
  useDocumentTitle('Browse');
  const [params, setParams] = useSearchParams();
  const library = useLibraryIndex();
  const { add, addingId } = useAddToLibrary();

  const q = params.get('q') ?? '';
  const format = params.get('format');
  const genre = params.get('genre');
  const status = params.get('status');
  const year = params.get('year');
  const sort = params.get('sort');

  const [search, setSearch] = useState(q);
  const settledSearch = useDebounced(search.trim(), 350);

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

  // Typing searches without adding a history entry per keystroke.
  useEffect(() => {
    if (settledSearch !== q) update({ q: settledSearch || null }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settledSearch]);

  // Back and forward change the URL under us; the box follows.
  useEffect(() => {
    setSearch(q);
  }, [q]);

  const query: CatalogQuery = {};
  if (q) query.q = q;
  if (isFormat(format)) query.format = format;
  if (isGenre(genre)) query.genre = genre;
  if (isStatus(status)) query.status = status;
  if (isYear(year)) query.year = year;
  if (isSort(sort)) query.sort = sort;

  const results = useCatalogTitles(query);
  // "Show more" can bring back a title already on screen when the ranking shifts between requests.
  const titles = useMemo(() => {
    const seen = new Set<number>();
    const list: CatalogTitle[] = [];
    for (const page of results.data?.pages ?? []) {
      for (const title of page.titles) {
        if (seen.has(title.id)) continue;
        seen.add(title.id);
        list.push(title);
      }
    }
    return list;
  }, [results.data]);

  const filtered = Boolean(query.q || query.format || query.genre || query.status || query.year);
  // Phones keep status, year, and order behind one button, so the covers start higher up.
  const [moreOpen, setMoreOpen] = useState(false);
  const moreInUse = [Boolean(query.status), Boolean(query.year), Boolean(query.sort)].filter(Boolean).length;
  // With a search and no chosen order, the server lists the closest names first.
  const sortValue = isSort(sort) ? sort : q ? 'match' : 'popular';
  const refreshing = results.isPlaceholderData && results.isFetching;

  const clear = () => {
    setSearch('');
    update({ q: null, format: null, genre: null, status: null, year: null });
  };

  return (
    <Page className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Browse</h1>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 basis-full sm:basis-64">
          <span className="sr-only">Search manga and manhwa by name</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            enterKeyHint="search"
            placeholder="Search by name"
            className="h-11 w-full rounded-control border border-line bg-layer pr-3 pl-9 text-md text-ink transition-[border-color] duration-150 hover:border-ink-off focus:border-accent md:h-10 md:text-base"
          />
        </label>

        <PillChoice
          label="Format"
          value={isFormat(format) ? format : 'ALL'}
          onChange={(value) => update({ format: value === 'ALL' ? null : value })}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'MANGA', label: 'Manga' },
            { value: 'MANHWA', label: 'Manhwa' },
          ]}
        />

        <Button className="ml-auto sm:hidden" aria-expanded={moreOpen} aria-controls="browse-more" onClick={() => setMoreOpen((open) => !open)}>
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          More
          {moreInUse > 0 && (
            <>
              <span aria-hidden="true" className="tabular text-accent">
                {moreInUse}
              </span>
              <span className="sr-only">, {moreInUse} in use</span>
            </>
          )}
        </Button>

        <div id="browse-more" className={cn('basis-full flex-wrap gap-3 sm:contents', moreOpen ? 'flex' : 'hidden')}>
          <div className="w-[calc(50%-0.375rem)] sm:w-36">
            <SelectControl aria-label="Status" value={isStatus(status) ? status : ''} onChange={(event) => update({ status: event.target.value || null })}>
              <option value="">Any status</option>
              {(Object.keys(STATUS_LABEL) as CatalogStatus[]).map((key) => (
                <option key={key} value={key}>
                  {STATUS_LABEL[key]}
                </option>
              ))}
            </SelectControl>
          </div>
          <div className="w-[calc(50%-0.375rem)] sm:w-32">
            <SelectControl aria-label="Release year" value={isYear(year) ? year : ''} onChange={(event) => update({ year: event.target.value || null })}>
              <option value="">Any year</option>
              {YEARS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </SelectControl>
          </div>
          <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
            <SelectControl
              aria-label="Sort by"
              value={sortValue}
              onChange={(event) => update({ sort: event.target.value === 'match' || (!q && event.target.value === 'popular') ? null : event.target.value })}
            >
              {q && <option value="match">Best match</option>}
              {(Object.keys(SORT_LABEL) as CatalogSort[]).map((key) => (
                <option key={key} value={key}>
                  {SORT_LABEL[key]}
                </option>
              ))}
            </SelectControl>
          </div>
        </div>
      </div>

      {/* One genre at a time. On phones the row scrolls sideways; from tablets up it wraps. */}
      <div
        role="group"
        aria-label="Genre"
        className="shelf-scroll -mx-4 -my-1 flex gap-1.5 px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        <button type="button" aria-pressed={!isGenre(genre)} onClick={() => update({ genre: null })} className={pillClass(!isGenre(genre))}>
          All genres
        </button>
        {CATALOG_GENRES.map((name) => (
          <button key={name} type="button" aria-pressed={genre === name} onClick={() => update({ genre: genre === name ? null : name })} className={pillClass(genre === name)}>
            {name}
          </button>
        ))}
      </div>

      {results.isPending ? (
        <div aria-busy="true" aria-label="Loading titles" className={gridClass}>
          {Array.from({ length: 18 }, (_, index) => (
            <PosterSkeleton key={index} />
          ))}
        </div>
      ) : results.isError ? (
        <ErrorState error={results.error} onRetry={() => void results.refetch()} />
      ) : titles.length === 0 ? (
        <EmptyState title={q ? `Nothing is named "${q}"` : 'No titles match these filters'} actions={filtered ? <Button onClick={clear}>Clear search and filters</Button> : undefined}>
          <p>{q ? 'Check the spelling, or try the original name. The search looks at names only.' : 'Try removing a filter, or pick another year.'}</p>
        </EmptyState>
      ) : (
        <>
          <ul aria-busy={refreshing || undefined} className={cn(gridClass, 'transition-opacity duration-150', refreshing && 'opacity-50')}>
            {titles.map((title, index) => (
              <li key={title.id}>
                <Poster
                  title={title}
                  meta={catalogMeta(title, ['format', 'year', 'score'])}
                  inLibrary={library.has(title.id)}
                  adding={addingId === title.id}
                  onAdd={add}
                  eager={index < 8}
                />
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
            {results.hasNextPage && (
              <Button size="lg" loading={results.isFetchingNextPage} onClick={() => void results.fetchNextPage()}>
                Show more
              </Button>
            )}
            <p role="status" className="tabular text-sm text-ink-3">
              {plural(titles.length, 'title')} shown{results.hasNextPage ? '' : '. That is all of them.'}
            </p>
          </div>
        </>
      )}

      <CatalogNote className="mt-6" />
    </Page>
  );
}
