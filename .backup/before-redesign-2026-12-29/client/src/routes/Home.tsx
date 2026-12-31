import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Upload } from 'lucide-react';
import { CATALOG_GENRES } from '@shared/contract.ts';
import type { CatalogHomeResponse, CatalogTitle, Format, HomeResponse, TitleSummary } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { useAccount } from '@/lib/auth.ts';
import { catalogFacts, catalogMeta, tintStyle, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import type { AddToLibrary } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { chapterNumber, firstName, FORMAT_LABEL, greeting, lastRead, readingTime, scoreLabel } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { useCatalogHome, useHome } from '@/lib/queries.ts';
import { buttonClass } from '@/components/Button.tsx';
import { CatalogNote, FactLine, LibraryAction, PillChoice, pillClass, Poster, PosterShelf, SearchBox, ShelfArrows, titlePath, useShelfScroll } from '@/components/Catalog.tsx';
import { Cover } from '@/components/Cover.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { ErrorState, Skeleton } from '@/components/States.tsx';

/** How many trending titles can take the spotlight. The rest are one tap away in Browse. */
const RANKED = 6;
/** One list at a time: twelve rows where there is room for columns, six on a phone. */
const LIST_ROWS = 12;
const LIST_ROWS_PHONE = 6;

/**
 * Home is open to everyone: it is the catalogue's front page. Someone who is signed in also gets
 * their own reading at the top and their totals at the foot.
 */
export function Home() {
  useDocumentTitle('Home');
  const { user, signedIn, pending } = useAccount();
  const catalog = useCatalogHome();
  const personal = useHome(signedIn);
  const library = useLibraryIndex();
  const { add, addingId } = useAddToLibrary();

  const name = firstName(user?.name ?? '');
  const reading = signedIn ? (personal.data?.continueReading ?? []).filter((title) => title.position) : [];
  const overview = signedIn ? personal.data?.overview : undefined;
  // A reader with something to go back to gets the lime there. Held back while that is still being
  // looked up, so the lime never appears on the spotlight and then moves.
  const resumeLeads = reading.length > 0 || (signedIn && personal.isPending);

  return (
    <Page className="flex flex-col gap-10 lg:gap-14">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {/*
          Held empty while the session is checked, so a reader never sees the visitor's heading flash
          by. The block keeps one height for both, so nothing below moves when the answer arrives.
        */}
        <div className={cn('mr-auto flex min-h-[3.25rem] min-w-0 flex-col justify-center', pending && 'invisible')}>
          <h1 className="text-xl font-extrabold tracking-tight">{signedIn ? `${greeting()}${name ? `, ${name}` : ''}` : 'Discover'}</h1>
          {/* The whole premise, before anything is pressed: the catalogue is open, the reading is your own files. */}
          {!signedIn && !pending && <p className="text-base text-ink-2">Find any series. Read it from your own files.</p>}
        </div>
        <SearchBox className="order-last basis-full sm:order-none sm:basis-72 lg:basis-80" />
        {signedIn ? (
          <Link to="/import" className={buttonClass()}>
            <Upload aria-hidden="true" className="size-4" />
            Import
          </Link>
        ) : (
          // Phones have Sign in in the bottom bar already.
          <Link to="/sign-in" className={cn(buttonClass(), 'max-md:hidden', pending && 'invisible')}>
            Sign in
          </Link>
        )}
      </header>

      {reading.length > 0 && <Resume titles={reading.slice(0, 3)} />}

      {catalog.isPending ? (
        <CatalogSkeleton />
      ) : catalog.isError ? (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      ) : (
        <>
          <Trending titles={catalog.data.trending} library={library} onAdd={add} addingId={addingId} quiet={resumeLeads} />
          <Popular data={catalog.data} library={library} onAdd={add} addingId={addingId} />
          <Lists data={catalog.data} />
          <Genres />
        </>
      )}

      {overview && overview.totalTitles > 0 && (
        <Section title="Your reading">
          <Overview overview={overview} />
        </Section>
      )}

      <CatalogNote />
    </Page>
  );
}

interface SectionProps {
  title: string;
  link?: { to: string; label: string };
  children: ReactNode;
}

const headingClass = 'text-lg font-extrabold tracking-tight';
const seeAllClass = 'text-sm font-bold text-ink-2 transition-colors duration-150 hover:text-ink';

function Section({ title, link, children }: SectionProps) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className={headingClass}>{title}</h2>
        {link && (
          <Link to={link.to} className={seeAllClass}>
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/**
 * Where the reader stopped, first on the page and holding the view's one lime button. The title
 * they were last in leads; the next two sit beside it.
 */
function Resume({ titles }: { titles: TitleSummary[] }) {
  const [lead, ...rest] = titles;
  if (!lead) return null;
  return (
    <Section title="Continue reading" link={{ to: '/library', label: 'Open library' }}>
      <div className={cn('grid gap-x-12 gap-y-7', rest.length > 0 && 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]')}>
        <ResumeLead title={lead} />
        {rest.length > 0 && (
          <ul className="flex flex-col gap-5 lg:justify-center">
            {rest.map((title) => (
              <li key={title.id}>
                <ContinueRow title={title} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}

function ResumeLead({ title }: { title: TitleSummary }) {
  const position = title.position;
  if (!position) return null;
  const to = `/read/${position.chapterId}`;
  const chapter = chapterNumber(position.chapterNumber);
  const page = `Page ${position.pageIndex + 1} of ${position.pageCount}`;
  return (
    <article
      aria-labelledby="resume-name"
      className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-5 gap-y-4 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-6"
    >
      {/* The button is the way in; the cover is a second one for a mouse or a finger. */}
      <Link to={to} tabIndex={-1} aria-hidden="true" className="rounded-control sm:row-span-2">
        <Cover src={title.coverUrl} name={title.name} isSample={false} eager />
      </Link>
      <div className="min-w-0 sm:self-end">
        <h3 id="resume-name" className="line-clamp-2 text-xl font-extrabold tracking-tight">
          {title.name}
        </h3>
        <p className="tabular mt-1 text-base text-ink-2">
          Chapter {chapter} · {page} · Last read {lastRead(position.updatedAt)}
        </p>
        <PageStrip className="mt-3 max-w-sm" total={position.pageCount} done={position.pageIndex + 1} label={page} />
      </div>
      <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:self-start">
        <Link to={to} className={buttonClass({ variant: 'primary', size: 'lg', className: 'max-xs:w-full' })}>
          Continue chapter {chapter}
        </Link>
      </div>
    </article>
  );
}

function ContinueRow({ title }: { title: TitleSummary }) {
  const position = title.position;
  if (!position) return null;
  return (
    <Link
      to={`/read/${position.chapterId}`}
      className="pressable -m-2 grid grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-4 rounded-panel p-2 hover:bg-layer"
    >
      <Cover src={title.coverUrl} name={title.name} isSample={false} />
      <div className="min-w-0">
        <p className="truncate text-base font-bold">{title.name}</p>
        <p className="tabular truncate text-sm text-ink-2">
          Ch. {chapterNumber(position.chapterNumber)} · Page {position.pageIndex + 1} of {position.pageCount}
        </p>
        <PageStrip
          className="mt-2"
          max={24}
          total={position.pageCount}
          done={position.pageIndex + 1}
          label={`Page ${position.pageIndex + 1} of ${position.pageCount}`}
        />
        <p className="mt-1.5 text-xs text-ink-3">Last read {lastRead(position.updatedAt)}</p>
      </div>
    </Link>
  );
}

interface CatalogActions {
  library: Map<number, TitleSummary>;
  onAdd: AddToLibrary;
  addingId: number | null;
}

/**
 * The lead: one trending title given room, and the ranking that chooses it. Pointing at a ranked
 * title, tabbing to it, or tapping it brings it into the spotlight. Nothing rotates on its own.
 *
 * The panel keeps one height whatever title it shows (the text is clamped to fit beside the cover),
 * so the ranking under it never moves while it is being used.
 */
function Trending({ titles, library, onAdd, addingId, quiet }: { titles: CatalogTitle[]; quiet: boolean } & CatalogActions) {
  const ranked = titles.slice(0, RANKED);
  const [chosen, setChosen] = useState(0);
  // Set when a finger lands on a ranked title that is not in the spotlight yet.
  const firstTouch = useRef(false);
  const index = Math.min(chosen, ranked.length - 1);
  const title = ranked[index];
  if (!title) return null;

  return (
    <section aria-labelledby="trending-heading">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="trending-heading" className={headingClass}>
          Trending now
        </h2>
        <Link to="/browse?sort=trending" className={seeAllClass}>
          See all
        </Link>
      </div>

      <div className="grid gap-x-8 gap-y-4 md:gap-y-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {/* The panel borrows the cover's own colour, so each title brings its light with it. */}
        <div id="spotlight" className="tinted grid rounded-sheet p-4 sm:p-7 lg:p-8" style={tintStyle(title.coverColor)}>
          <article
            key={title.id}
            aria-labelledby="spotlight-name"
            className="swap grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-4 gap-y-4 sm:grid-cols-[12.5rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr_auto] sm:gap-x-7 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-x-8 min-[90rem]:grid-cols-[16rem_minmax(0,1fr)]"
          >
            {/* The name beside it is the link; the cover is a second way in for a mouse or a finger. */}
            <Link to={titlePath(title.id)} tabIndex={-1} aria-hidden="true" className="self-start rounded-control sm:row-span-3">
              <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} eager />
            </Link>

            {/* On a phone this block is as tall as its fullest case (three lines of name, two of facts). */}
            <div className="min-w-0 max-sm:min-h-[11rem]">
              <h3
                id="spotlight-name"
                className="line-clamp-3 text-2xl font-extrabold tracking-tight sm:line-clamp-2 lg:text-3xl xl:text-2xl min-[90rem]:text-3xl"
              >
                <Link to={titlePath(title.id)} className="rounded-md">
                  {title.name}
                </Link>
              </h3>
              <FactLine
                className="tabular ink-tint mt-2 max-h-[2.75rem] text-base"
                facts={[
                  `No. ${index + 1}`,
                  ...catalogFacts(title, ['format']),
                  // The narrowest phones have room for two lines of facts; the year is the one to go.
                  ...catalogFacts(title, ['year']).map((text) => ({ text, className: 'max-[22.5rem]:hidden' })),
                  ...catalogFacts(title, ['status', 'score']),
                ]}
              />
              {title.genres.length > 0 && <p className="ink-tint truncate text-base">{title.genres.slice(0, 4).join(', ')}</p>}
            </div>

            {/* Always three lines tall on a phone, so the buttons and the ranking stay where they are. */}
            <p className="ink-tint col-span-2 line-clamp-3 min-h-[4.5rem] max-w-xl self-start text-md leading-relaxed sm:col-span-1 sm:col-start-2 sm:min-h-0 lg:line-clamp-4 min-[90rem]:line-clamp-6">
              {title.description || 'The catalogue has no summary for this title.'}
            </p>

            <div className="col-span-2 flex flex-col gap-3 xs:flex-row sm:col-span-1 sm:col-start-2 sm:self-end">
              <LibraryAction title={title} entry={library.get(title.id)} adding={addingId === title.id} onAdd={onAdd} quiet={quiet} />
              <Link to={titlePath(title.id)} className={buttonClass({ size: 'lg' })}>
                Details
              </Link>
            </div>
          </article>
        </div>

        {/* Phones: the ranking is a strip of covers under the panel. A tap puts that title in the spotlight. */}
        <div role="group" aria-label="Trending titles. Choose one to show it above." className="grid grid-cols-6 gap-2 md:hidden">
          {ranked.map((entry, position) => {
            const shown = position === index;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={shown}
                aria-controls="spotlight"
                aria-label={`${position + 1}. ${entry.name}`}
                onClick={() => setChosen(position)}
                className="pressable rounded-control"
              >
                <Cover
                  src={entry.coverUrl}
                  name={entry.name}
                  tint={entry.coverColor}
                  className={cn('rounded-md transition-opacity duration-150', shown ? 'outline-2 outline-offset-2 outline-accent' : 'opacity-55')}
                />
                <span className={cn('tabular mt-2 block text-center text-sm font-extrabold', shown ? 'text-accent' : 'text-ink-3')}>{position + 1}</span>
              </button>
            );
          })}
        </div>

        {/* From tablets up: a named list. Under the panel it reads down two columns; beside it, one. */}
        <ol
          aria-labelledby="trending-heading"
          className="min-w-0 max-md:hidden md:max-xl:grid md:max-xl:grid-flow-col md:max-xl:grid-cols-2 md:max-xl:grid-rows-3 md:max-xl:gap-x-6 xl:flex xl:flex-col xl:justify-between"
        >
          {ranked.map((entry, position) => {
            const shown = position === index;
            return (
              <li key={entry.id}>
                <Link
                  to={titlePath(entry.id)}
                  aria-current={shown ? 'true' : undefined}
                  onPointerDown={(event) => {
                    firstTouch.current = event.pointerType === 'touch' && !shown;
                  }}
                  onMouseEnter={() => setChosen(position)}
                  onFocus={() => setChosen(position)}
                  onClick={(event) => {
                    // A finger cannot hover. Its first tap brings the title into the spotlight; the next one opens it.
                    if (!firstTouch.current) return;
                    firstTouch.current = false;
                    event.preventDefault();
                    setChosen(position);
                  }}
                  className={cn(
                    'pressable grid grid-cols-[1.5rem_2.25rem_minmax(0,1fr)] items-center gap-3 rounded-control px-2 py-1.5 hover:bg-layer',
                    shown && 'bg-layer',
                  )}
                >
                  <span className={cn('tabular text-center text-lg font-extrabold', shown ? 'text-accent' : 'text-ink-3')}>{position + 1}</span>
                  <Cover src={entry.coverUrl} name={entry.name} tint={entry.coverColor} className="rounded-md" />
                  <span className="min-w-0">
                    <span className="block truncate text-base font-bold">{entry.name}</span>
                    <span className="tabular block truncate text-sm text-ink-3">{catalogMeta(entry, ['format', 'score'])}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/** One shelf, two formats: the switch changes what the shelf holds instead of stacking a second row. */
function Popular({ data, library, onAdd, addingId }: { data: CatalogHomeResponse } & CatalogActions) {
  const [format, setFormat] = useState<Format>('MANGA');
  const titles = format === 'MANGA' ? data.popularManga : data.popularManhwa;
  const shelf = useShelfScroll();

  return (
    <section aria-labelledby="popular-heading">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 id="popular-heading" className={headingClass}>
          Most popular
        </h2>
        {/* On phones the switch takes its own row, so the heading and "See all" stay on one line. */}
        <PillChoice
          className="max-sm:order-last max-sm:basis-full"
          label="Format"
          value={format}
          onChange={setFormat}
          options={[
            { value: 'MANGA', label: 'Manga' },
            { value: 'MANHWA', label: 'Manhwa' },
          ]}
        />
        <div className="ml-auto flex items-center gap-2">
          <Link to={`/browse?format=${format}&sort=popular`} className={cn(seeAllClass, 'px-2')}>
            See all
          </Link>
          <ShelfArrows shelf={shelf} />
        </div>
      </div>
      {/* Keyed by format, so switching starts the new shelf from its first cover. */}
      <PosterShelf key={format} shelf={shelf} label={`Most popular ${FORMAT_LABEL[format].toLowerCase()}`}>
        {titles.map((title) => (
          <li key={title.id}>
            <Poster title={title} meta={catalogMeta(title, ['year', 'score'])} inLibrary={library.has(title.id)} adding={addingId === title.id} onAdd={onAdd} />
          </li>
        ))}
      </PosterShelf>
    </section>
  );
}

type ListKey = 'topRated' | 'newSeries' | 'recentlyCompleted';

const LISTS: { value: ListKey; label: string; link: string }[] = [
  { value: 'topRated', label: 'Top rated', link: '/browse?sort=rating' },
  { value: 'newSeries', label: 'New series', link: '/browse?sort=newest' },
  { value: 'recentlyCompleted', label: 'Just completed', link: '/browse?status=COMPLETED&sort=newest' },
];

/**
 * Three lists in the space of one. The switch swaps what the rows hold, so the page does not
 * repeat the same block three times over.
 */
function Lists({ data }: { data: CatalogHomeResponse }) {
  const [key, setKey] = useState<ListKey>('topRated');
  const list = LISTS.find((entry) => entry.value === key) ?? LISTS[0]!;
  const rows = data[key].slice(0, LIST_ROWS);
  // Only the rating list has an order worth numbering.
  const ranked = key === 'topRated';
  const Rows = ranked ? 'ol' : 'ul';

  return (
    <section aria-labelledby="lists-heading">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 id="lists-heading" className={headingClass}>
          What to read next
        </h2>
        <PillChoice className="max-sm:order-last max-sm:basis-full" label="List" value={key} onChange={setKey} options={LISTS} />
        <Link to={list.link} className={cn(seeAllClass, 'ml-auto px-2')}>
          See all
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="text-base text-ink-2">The catalogue has nothing for this list right now.</p>
      ) : (
        // Rows run down each column, so a numbered list reads 1 to 4 before it starts the next column.
        <Rows key={key} aria-label={list.label} className="swap md:grid md:grid-flow-col md:grid-cols-2 md:grid-rows-6 md:gap-x-10 xl:grid-cols-3 xl:grid-rows-4">
          {rows.map((title, position) => (
            <li key={title.id} className={cn('border-b border-line-soft', position >= LIST_ROWS_PHONE && 'max-md:hidden')}>
              <Link
                to={titlePath(title.id)}
                className={cn(
                  'pressable -mx-2 grid items-center gap-3 rounded-control px-2 py-2 hover:bg-layer',
                  ranked ? 'grid-cols-[1.5rem_2.25rem_minmax(0,1fr)_auto]' : 'grid-cols-[2.25rem_minmax(0,1fr)_auto]',
                )}
              >
                {ranked && <span className="tabular text-center text-base font-extrabold text-ink-3">{position + 1}</span>}
                <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} className="rounded-md" />
                <span className="min-w-0">
                  <span className="block truncate text-base font-bold">{title.name}</span>
                  <span className="tabular block truncate text-sm text-ink-3">
                    {key === 'recentlyCompleted'
                      ? [FORMAT_LABEL[title.format], title.chapterCount ? `${title.chapterCount} chapters` : null].filter(Boolean).join(' · ')
                      : catalogMeta(title, ['format', 'year'])}
                  </span>
                </span>
                {title.score ? <span className="tabular text-base font-bold text-ink-2">{scoreLabel(title.score)}</span> : null}
              </Link>
            </li>
          ))}
        </Rows>
      )}
    </section>
  );
}

function Genres() {
  return (
    <Section title="Browse by genre">
      <ul className="flex flex-wrap gap-2">
        {CATALOG_GENRES.map((genre) => (
          <li key={genre}>
            <Link to={`/browse?genre=${encodeURIComponent(genre)}`} className={cn(pillClass(false), 'flex items-center')}>
              {genre}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Overview({ overview }: { overview: HomeResponse['overview'] }) {
  // A figure that is still zero says nothing, so a new reader is not shown a row of noughts.
  const items = [
    { label: 'Titles in library', count: overview.totalTitles, value: overview.totalTitles.toLocaleString() },
    { label: 'Currently reading', count: overview.reading, value: overview.reading.toLocaleString() },
    { label: 'Completed titles', count: overview.completed, value: overview.completed.toLocaleString() },
    { label: 'Chapters read', count: overview.chaptersRead, value: overview.chaptersRead.toLocaleString() },
    { label: 'Time spent reading', count: overview.secondsRead, value: readingTime(overview.secondsRead) },
  ].filter((item) => item.count > 0);
  return (
    <dl className="flex flex-wrap gap-x-12 gap-y-5">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse gap-0.5">
          <dt className="text-sm text-ink-2">{item.label}</dt>
          <dd className="tabular text-xl font-extrabold tracking-tight">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Holds the shape of the page while the catalogue loads, so nothing jumps when it arrives. */
function CatalogSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the catalogue" className="flex flex-col gap-10 lg:gap-14">
      <div>
        <Skeleton className="mb-4 h-6 w-36 rounded-md" />
        <div className="grid gap-x-8 gap-y-4 md:gap-y-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          {/* The panel's own heights: its cover plus padding, and on phones the summary and buttons under it. */}
          <Skeleton className="h-[26.25rem] rounded-sheet xs:h-[22.5rem] sm:h-[22.25rem] lg:h-[24.25rem] min-[90rem]:h-[28rem]" />
          <div className="grid grid-cols-6 gap-2 md:hidden">
            {Array.from({ length: RANKED }, (_, index) => (
              <Skeleton key={index} className="aspect-[2/3] rounded-md" />
            ))}
          </div>
          <div className="grid gap-3 max-md:hidden md:max-xl:grid-cols-2 xl:content-between">
            {Array.from({ length: RANKED }, (_, index) => (
              <Skeleton key={index} className="h-[3.375rem]" />
            ))}
          </div>
        </div>
      </div>
      <div>
        <Skeleton className="mb-4 h-7 w-44 rounded-md" />
        <div className="shelf overflow-hidden">
          {Array.from({ length: 9 }, (_, index) => (
            <Skeleton key={index} className="aspect-[2/3]" />
          ))}
        </div>
      </div>
    </div>
  );
}
