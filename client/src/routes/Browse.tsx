import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { CATALOG_GENRES } from '@shared/contract.ts';
import type { CatalogQuery, CatalogSort, CatalogStatus, CatalogTitle, Format } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { errorMessage } from '@/lib/api.ts';
import { catalogMeta, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { plural } from '@/lib/format.ts';
import { useDebounced, useDocumentTitle } from '@/lib/hooks.ts';
import { useCatalogTitles } from '@/lib/queries.ts';
import { Button } from '@/components/Button.tsx';
import { CatalogNote, PillChoice, Poster, PosterSkeleton, searchClass } from '@/components/Catalog.tsx';
import { ChipGroup, SelectControl, SelectField } from '@/components/Field.tsx';
import { MatureNote } from '@/components/MatureDialog.tsx';
import { InspectorDrawer } from '@/components/Overlays.tsx';
import { EmptyState, ErrorState } from '@/components/States.tsx';

const SORT_LABEL: Record<CatalogSort, string> = {
  rating: 'Top rated',
  popular: 'Most popular',
  trending: 'Trending',
  newest: 'Newest',
  name: 'Name, A to Z',
};
const STATUS_LABEL: Record<CatalogStatus, string> = { ONGOING: 'Ongoing', COMPLETED: 'Completed', HIATUS: 'On hiatus' };
/** Lowest scores the rating filter offers, as the catalogue counts them (out of 100). */
const SCORES = ['70', '80', '90'] as const;

const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 1979 }, (_, index) => String(THIS_YEAR - index));

const isFormat = (value: string | null): value is Format => value === 'MANGA' || value === 'MANHWA';
const isSort = (value: string | null): value is CatalogSort => value !== null && value in SORT_LABEL;
const isStatus = (value: string | null): value is CatalogStatus => value !== null && value in STATUS_LABEL;
const isScore = (value: string | null): value is (typeof SCORES)[number] => (SCORES as readonly (string | null)[]).includes(value);
const isYear = (value: string | null): value is string => value !== null && YEARS.includes(value);
const isGenre = (value: string) => (CATALOG_GENRES as readonly string[]).includes(value);

/** "8+" beside the star the ratings use, so the filter reads as the same thing. */
const atLeast = (score: string) => (
  <span className="inline-flex items-center gap-1">
    <Star aria-hidden="true" className="size-3.5 fill-current" />
    {Number(score) / 10}+
  </span>
);

/** How many pages of titles come in by themselves on the way down. Then the list waits for a press, which keeps the foot of the page in reach and AniList from being asked too often. */
const PAGES_IN_A_ROW = 6;

const gridClass = 'grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(9.25rem,1fr))] sm:gap-x-5';

/** The whole catalogue, searchable and filterable. Every choice lives in the address, so a view can be shared or revisited. */
export function Browse() {
  useDocumentTitle('Browse');
  const [params, setParams] = useSearchParams();
  const library = useLibraryIndex();
  const add = useAddToLibrary();

  const q = params.get('q') ?? '';
  const format = params.get('format');
  const status = params.get('status');
  const score = params.get('score');
  const from = params.get('from');
  const to = params.get('to');
  const sort = params.get('sort');
  const genreParam = params.get('genre') ?? '';
  // Several genres travel in one parameter, so a link with a single genre keeps working.
  const genres = useMemo(() => [...new Set(genreParam.split(',').filter(isGenre))], [genreParam]);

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
  if (genres.length > 0) query.genres = genres.join(',');
  if (isStatus(status)) query.status = status;
  if (isYear(from)) query.yearFrom = from;
  if (isYear(to)) query.yearTo = to;
  if (isScore(score)) query.minScore = score;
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

  // The next titles are asked for well before the last ones are reached.
  const foot = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetching, isError, fetchNextPage } = results;
  const pageCount = results.data?.pages.length ?? 0;
  const goesOn = hasNextPage && !isError && pageCount % PAGES_IN_A_ROW !== 0;
  useEffect(() => {
    if (!goesOn || isFetching || !foot.current) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && void fetchNextPage(), { rootMargin: '0px 0px 1200px' });
    observer.observe(foot.current);
    return () => observer.disconnect();
  }, [goesOn, isFetching, fetchNextPage]);

  const years = query.yearFrom && query.yearTo ? (query.yearFrom === query.yearTo ? query.yearFrom : `${query.yearFrom} to ${query.yearTo}`) : query.yearFrom ? `From ${query.yearFrom}` : query.yearTo ? `Up to ${query.yearTo}` : null;
  /** Every choice made in the filter panel, each with the way to undo it. They sit above the results as chips. */
  const chosen: { key: string; label: ReactNode; name: string; clear: () => void }[] = [
    ...genres.map((genre) => ({ key: genre, label: genre, name: genre, clear: () => update({ genre: genres.filter((other) => other !== genre).join(',') || null }) })),
    ...(query.status ? [{ key: 'status', label: STATUS_LABEL[query.status], name: STATUS_LABEL[query.status], clear: () => update({ status: null }) }] : []),
    ...(query.minScore ? [{ key: 'score', label: atLeast(query.minScore), name: `rated ${Number(query.minScore) / 10} or higher`, clear: () => update({ score: null }) }] : []),
    ...(years ? [{ key: 'years', label: years, name: `released ${years.toLowerCase()}`, clear: () => update({ from: null, to: null }) }] : []),
  ];
  const clearFilters = () => update({ genre: null, status: null, score: null, from: null, to: null });

  const [filtersOpen, setFiltersOpen] = useState(false);
  // With no chosen order the server lists the best rated first, or the closest names when there is a search.
  const sortValue = isSort(sort) ? sort : q ? 'match' : 'rating';
  const setSort = (value: string) => update({ sort: value === 'match' || (!q && value === 'rating') ? null : value });
  const sortOptions = (
    <>
      {q && <option value="match">Best match</option>}
      {(Object.keys(SORT_LABEL) as CatalogSort[]).map((key) => (
        <option key={key} value={key}>
          {SORT_LABEL[key]}
        </option>
      ))}
    </>
  );
  const yearOptions = YEARS.map((value) => (
    <option key={value} value={value}>
      {value}
    </option>
  ));
  const refreshing = results.isPlaceholderData && results.isFetching;

  return (
    <Page className="flex flex-col gap-5">
      <h1 className="display text-3xl sm:text-4xl">Browse</h1>

      <div className="flex flex-wrap items-center gap-3">
        {/* On phones the search and the filter button share the first row, and the format pills take the second. */}
        <label className="relative min-w-0 flex-1 sm:basis-64">
          <span className="sr-only">Search manga and manhwa by name</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-2" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            enterKeyHint="search"
            placeholder="Search by name"
            className={searchClass}
          />
        </label>

        <PillChoice
          className="order-last basis-full sm:order-none sm:basis-auto"
          label="Format"
          value={isFormat(format) ? format : 'ALL'}
          onChange={(value) => update({ format: value === 'ALL' ? null : value })}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'MANGA', label: 'Manga' },
            { value: 'MANHWA', label: 'Manhwa' },
          ]}
        />

        {/* Phones keep the order inside the filter panel, so the covers start higher up. */}
        <div className="hidden w-44 sm:block">
          <SelectControl aria-label="Sort by" value={sortValue} onChange={(event) => setSort(event.target.value)}>
            {sortOptions}
          </SelectControl>
        </div>

        <Button aria-haspopup="dialog" onClick={() => setFiltersOpen(true)}>
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          Filters
          {chosen.length > 0 && (
            <>
              <span aria-hidden="true" className="tabular text-accent">
                {chosen.length}
              </span>
              <span className="sr-only">, {chosen.length} in use</span>
            </>
          )}
        </Button>
      </div>

      {chosen.length > 0 && (
        <ul aria-label="Filters in use" className="-mt-1 flex flex-wrap items-center gap-1.5">
          {chosen.map((filter) => (
            <li key={filter.key}>
              <button
                type="button"
                aria-label={`Remove filter: ${filter.name}`}
                onClick={filter.clear}
                className="pressable flex h-9 items-center gap-1.5 rounded-full bg-raised pr-2.5 pl-3.5 text-sm font-semibold text-ink hover:bg-raised-hover md:h-8"
              >
                {filter.label}
                <X aria-hidden="true" className="size-3.5 text-ink-2" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={clearFilters} className="pressable h-9 rounded-full px-3 text-sm font-semibold text-ink-2 hover:text-ink md:h-8">
              Clear all
            </button>
          </li>
        </ul>
      )}

      {results.isPending ? (
        <div aria-busy="true" aria-label="Loading titles" className={gridClass}>
          {Array.from({ length: 18 }, (_, index) => (
            <PosterSkeleton key={index} />
          ))}
        </div>
      ) : results.isError && titles.length === 0 ? (
        <ErrorState error={results.error} onRetry={() => void results.refetch()} />
      ) : titles.length === 0 ? (
        <EmptyState
          title={q ? `Nothing is named "${q}"` : 'No titles match these filters'}
          actions={
            q || query.format || chosen.length > 0 ? (
              <Button
                onClick={() => {
                  setSearch('');
                  update({ q: null, format: null, genre: null, status: null, score: null, from: null, to: null });
                }}
              >
                Clear search and filters
              </Button>
            ) : undefined
          }
        >
          <p>{q ? 'Check the spelling, or try the original name. The search looks at names only, and lists a mature series only when its cast is known to be adult.' : 'Try removing a filter. A title must match every one of them.'}</p>
          {!q && <MatureNote />}
        </EmptyState>
      ) : (
        <>
          <ul aria-busy={refreshing || undefined} className={cn(gridClass, 'transition-opacity duration-150', refreshing && 'opacity-50')}>
            {titles.map((title, index) => (
              <li key={title.id}>
                <Poster
                  title={title}
                  meta={title.otherName ? `Also called ${title.otherName}` : catalogMeta(title, ['format', 'year'])}
                  inLibrary={library.has(title.id)}
                  onAdd={add}
                  eager={index < 8}
                />
              </li>
            ))}
            {results.isFetchingNextPage && Array.from({ length: 8 }, (_, index) => <li key={`next-${index}`} aria-hidden="true"><PosterSkeleton /></li>)}
          </ul>

          <div ref={foot} className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
            {results.isError && (
              <p role="alert" className="basis-full text-md text-ink-2">
                {errorMessage(results.error)}
              </p>
            )}
            {hasNextPage && !goesOn && (
              <Button size="lg" loading={results.isFetchingNextPage} onClick={() => void fetchNextPage()}>
                {isError ? 'Try again' : 'Show more'}
              </Button>
            )}
            <p role="status" className="tabular text-sm text-ink-3">
              {plural(titles.length, 'title')} shown{results.hasNextPage ? '' : '. That is all of them.'}
            </p>
            {/* A search by name leaves none of them out. */}
            {!q && <MatureNote />}
          </div>
        </>
      )}

      <CatalogNote className="mt-6" />

      {/* Every choice applies at once, so the results behind the panel are already the answer. */}
      <InspectorDrawer open={filtersOpen} onOpenChange={setFiltersOpen} title="Filters">
        <div className="flex flex-col gap-7 px-5 pt-6 md:px-6">
          {/* Hidden from screen readers: the drawer already announces this name. */}
          <p aria-hidden="true" className="text-lg font-title">Filters</p>

          <div className="sm:hidden">
            <SelectField label="Sort by" value={sortValue} onChange={(event) => setSort(event.target.value)}>
              {sortOptions}
            </SelectField>
          </div>

          <div className="flex flex-col gap-2">
            <ChipGroup label="Genres" options={CATALOG_GENRES} selected={genres} onChange={(next) => update({ genre: next.join(',') || null })} />
            <p className="text-sm text-ink-3">A title must have every genre you pick.</p>
          </div>

          <Choice label="Rating">
            <PillChoice
              label="Rating"
              value={isScore(score) ? score : 'ANY'}
              onChange={(value) => update({ score: value === 'ANY' ? null : value })}
              options={[{ value: 'ANY', label: 'Any' }, ...SCORES.map((value) => ({ value, label: atLeast(value) }))]}
            />
          </Choice>

          <Choice label="Status">
            <PillChoice
              label="Status"
              value={isStatus(status) ? status : 'ANY'}
              onChange={(value) => update({ status: value === 'ANY' ? null : value })}
              options={[{ value: 'ANY', label: 'Any' }, ...(Object.keys(STATUS_LABEL) as CatalogStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] }))]}
            />
          </Choice>

          {/* Moving one end past the other brings the other along, so the range is never empty. */}
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Released from"
              value={isYear(from) ? from : ''}
              onChange={({ target }) => update({ from: target.value || null, ...(target.value && isYear(to) && target.value > to ? { to: target.value } : {}) })}
            >
              <option value="">Any year</option>
              {yearOptions}
            </SelectField>
            <SelectField
              label="Released up to"
              value={isYear(to) ? to : ''}
              onChange={({ target }) => update({ to: target.value || null, ...(target.value && isYear(from) && target.value < from ? { from: target.value } : {}) })}
            >
              <option value="">Any year</option>
              {yearOptions}
            </SelectField>
          </div>

          <Choice label="Mature series">
            <MatureNote onAsk={() => setFiltersOpen(false)} />
          </Choice>

          {/* Stays in reach at the foot of the panel however far the choices scroll. */}
          <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-line-soft bg-layer px-5 py-3 md:-mx-6 md:px-6">
            <Button size="lg" disabled={chosen.length === 0} onClick={clearFilters}>
              Clear all
            </Button>
            <Button variant="primary" size="lg" className="flex-1" onClick={() => setFiltersOpen(false)}>
              Show titles
            </Button>
          </div>
        </div>
      </InspectorDrawer>
    </Page>
  );
}

/** A visible name over a row of pills. */
function Choice({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
    </div>
  );
}
