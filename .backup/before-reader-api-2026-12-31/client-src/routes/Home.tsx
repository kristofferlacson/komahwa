import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Upload } from 'lucide-react';
import { CATALOG_GENRES } from '@shared/contract.ts';
import type { CatalogHomeResponse, CatalogTitle, Format, HomeResponse, TitleSummary } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { useAccount } from '@/lib/auth.ts';
import { catalogFacts, catalogMeta, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import type { AddToLibrary } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { chapterNumber, firstName, FORMAT_LABEL, greeting, lastRead, readingTime, scoreLabel, SHELF_LABEL } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { useCatalogHome, useConfig, useHome } from '@/lib/queries.ts';
import { useSampleTitles } from '@/lib/sample.ts';
import { Button, buttonClass } from '@/components/Button.tsx';
import { CatalogNote, FactLine, LibraryAction, PillChoice, pillClass, Poster, PosterShelf, SearchBox, ShelfArrows, titlePath, useShelfScroll } from '@/components/Catalog.tsx';
import { Cover } from '@/components/Cover.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { ErrorState, Skeleton, Wordmark } from '@/components/States.tsx';

/** One list at a time: twelve rows where there is room for columns, six on a phone. */
const LIST_ROWS = 12;
const LIST_ROWS_PHONE = 6;

/** How many covers hang on the hero's wall: four rows of six, or six of four on a narrow screen. */
const WALL_COVERS = 24;

/** Where an element falls in the hero's entrance: each beat starts a moment after the one before. */
const beat = (index: number) => ({ '--i': index }) as CSSProperties;

/**
 * Home is open to everyone: it is the catalogue's front page. It opens on a hero: for a visitor,
 * what PANEL is over a wall of covers; for a reader, the title they were last in.
 */
export function Home() {
  useDocumentTitle('Home');
  const { user, signedIn, pending } = useAccount();
  const catalog = useCatalogHome();
  const personal = useHome(signedIn);
  const library = useLibraryIndex();
  const { add, addingId } = useAddToLibrary();

  const name = firstName(user?.name ?? '');
  const hello = `${greeting()}${name ? `, ${name}` : ''}`;
  const reading = signedIn ? (personal.data?.continueReading ?? []).filter((title) => title.position) : [];
  const [lead, ...rest] = reading.slice(0, 3);
  const overview = signedIn ? personal.data?.overview : undefined;
  // What leads the page depends on whether the reader has something to go back to. The hero and
  // the catalogue wait for that answer, so the page never opens one way and then rearranges itself.
  const settling = pending || (signedIn && personal.isPending);
  // Someone with chapters of their own knows how reading works here; everyone else is told.
  const ownChapters = signedIn && (reading.length > 0 || (personal.data?.recentlyAdded ?? []).some((title) => title.chapterCount > 0));

  return (
    <>
      {/* The hero runs edge to edge; its words keep the page's margins. */}
      {/* From 768px it starts under the floating bar, so the artwork reaches the window's top edge. */}
      <div className="relative isolate flex min-h-[36rem] flex-col sm:min-h-[42rem] md:-mt-[4.25rem] xl:min-h-[min(46rem,88svh)]">
        <div aria-hidden="true" className="art [--art-band:52%] md:[--art-band:58%]">
          {settling ? null : lead ? <Art src={lead.coverUrl} /> : catalog.data && <Wall data={catalog.data} />}
        </div>
        <div className="mx-auto flex w-full max-w-[88rem] flex-1 flex-col gap-5 px-4 pt-4 pb-6 sm:px-6 md:pt-28 lg:px-10 lg:pb-10">
          {/* Phones have no top bar, so the name and the catalogue search sit here, on the same glass. */}
          <div className="navbar flex h-14 items-center gap-3 rounded-full pr-1.5 pl-5 md:hidden">
            <Wordmark className="text-lg" />
            <SearchBox className="min-w-0 flex-1" />
          </div>
          <div className="mt-auto flex flex-col gap-5 pt-16">
            {/* When a title leads the hero, the greeting is the page's heading. It sits below the artwork, where it always reads. */}
            {lead && <h1 className="display text-xl">{hello}</h1>}
            {settling ? null : lead ? <ResumeLead title={lead} /> : <Pitch signedIn={signedIn} hello={hello} />}
          </div>
        </div>
      </div>

      <Page className="flex flex-col gap-14 lg:gap-20">
        {rest.length > 0 && (
          <Section title="Continue reading">
            <ul className="grid gap-x-10 gap-y-1 md:grid-cols-2">
              {rest.map((title) => (
                <li key={title.id}>
                  <ContinueRow title={title} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        {catalog.isPending || settling ? (
          <CatalogSkeleton />
        ) : catalog.isError ? (
          <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
        ) : (
          <>
            <Trending titles={catalog.data.trending} library={library} onAdd={add} addingId={addingId} startOpen={!lead} />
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

        {/* The page closes on how reading works here, with the way in. */}
        {!settling && !ownChapters && <OwnFiles signedIn={signedIn} />}

        <CatalogNote />
      </Page>
    </>
  );
}

interface SectionProps {
  title: string;
  children: ReactNode;
}

const headingClass = 'display text-2xl sm:text-3xl';
const seeAllClass = 'text-base font-semibold text-ink-2 transition-colors duration-150 hover:text-ink';

function Section({ title, children }: SectionProps) {
  return (
    <section className="emerge">
      <h2 className="display mb-5 text-xl sm:text-2xl">{title}</h2>
      {children}
    </section>
  );
}

/** The hero's picture for a visitor: both popular lists, taken turn about so manga and manhwa mix. */
function Wall({ data }: { data: CatalogHomeResponse }) {
  const covers = data.popularManga
    .flatMap((title, index) => [title, data.popularManhwa[index]])
    .filter((title): title is CatalogTitle => Boolean(title?.coverUrl))
    .slice(0, WALL_COVERS);
  return (
    <ul className="wall">
      {covers.map((title) => (
        <li key={title.id}>
          <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} />
        </li>
      ))}
    </ul>
  );
}

/** One cover, cropped wide, as the picture behind a title's words. Decorative: the name is always in text. */
function Art({ src }: { src: string | null }) {
  const [loaded, setLoaded] = useState(false);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      // Catalogue covers live on another site. It is not told which PANEL page asked for them.
      referrerPolicy="no-referrer"
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      className={cn('size-full object-cover object-[50%_22%] transition-opacity duration-500 ease-out', loaded ? 'opacity-100' : 'opacity-0')}
    />
  );
}

/** What PANEL is and the way in, for anyone with nothing of their own to go back to. */
function Pitch({ signedIn, hello }: { signedIn: boolean; hello: string }) {
  const location = useLocation();
  const premise = 'Find any series. Read it from your own files.';
  return (
    <>
      <h1 className="rise display max-w-[10em] text-3xl sm:text-5xl xl:text-6xl 2xl:text-7xl">
        {signedIn ? (
          hello
        ) : (
          <>
            <span className="block">Find any series.</span> Read it from your own files.
          </>
        )}
      </h1>
      <p className="rise mt-4 max-w-[30rem] text-md leading-relaxed text-ink-2 sm:mt-5 sm:text-lg" style={beat(1)}>
        {signedIn ? premise : 'An open catalogue of manga and manhwa, and a reader for the files you own.'}
      </p>
      <div className="rise mt-7 flex flex-col gap-3 xs:flex-row" style={beat(2)}>
        {signedIn ? (
          <>
            <Link to="/browse" className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Browse the catalogue
            </Link>
            <Link to="/library" className={buttonClass({ size: 'lg' })}>
              Open library
            </Link>
          </>
        ) : (
          <>
            <Link to="/sign-up" state={{ from: location.pathname + location.search }} className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Create account
            </Link>
            <Link to="/browse" className={buttonClass({ size: 'lg' })}>
              Browse the catalogue
            </Link>
          </>
        )}
      </div>
    </>
  );
}

/** Where the reader stopped, as the hero: the title they were last in, with its cover as the picture behind it. */
function ResumeLead({ title }: { title: TitleSummary }) {
  const position = title.position;
  if (!position) return null;
  const to = `/read/${position.chapterId}`;
  const chapter = chapterNumber(position.chapterNumber);
  const page = `Page ${position.pageIndex + 1} of ${position.pageCount}`;
  return (
    <article
      aria-labelledby="resume-name"
      className="rise grid grid-cols-[5.5rem_minmax(0,1fr)] items-end gap-x-5 gap-y-5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-x-7 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-x-9"
    >
      {/* The button is the way in; the cover is a second one for a mouse or a finger. */}
      <Link to={to} tabIndex={-1} aria-hidden="true" className="rounded-cover sm:row-span-2">
        <Cover src={title.coverUrl} name={title.name} isSample={false} eager />
      </Link>
      <div className="min-w-0">
        <h2 id="resume-name" className="display line-clamp-2 text-2xl sm:text-4xl xl:text-5xl">
          {title.name}
        </h2>
        <p className="tabular mt-2 text-md text-ink-2">
          Chapter {chapter} · {page} · Last read {lastRead(position.updatedAt)}
        </p>
        <PageStrip className="mt-4 max-w-md" total={position.pageCount} done={position.pageIndex + 1} label={page} />
      </div>
      <div className="col-span-2 flex flex-col gap-3 xs:flex-row sm:col-span-1 sm:col-start-2">
        <Link to={to} className={buttonClass({ variant: 'primary', size: 'lg' })}>
          Continue chapter {chapter}
        </Link>
        <Link to="/library" className={buttonClass({ size: 'lg' })}>
          Open library
        </Link>
      </div>
    </article>
  );
}

function ContinueRow({ title }: { title: TitleSummary }) {
  const position = title.position;
  if (!position) return null;
  return (
    <Link to={`/read/${position.chapterId}`} className="pressable grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-4 rounded-control p-2 hover:bg-layer">
      <Cover src={title.coverUrl} name={title.name} isSample={false} />
      <div className="min-w-0">
        <p className="truncate text-md font-semibold">{title.name}</p>
        <p className="tabular truncate text-base text-ink-2">
          Chapter {chapterNumber(position.chapterNumber)} · Page {position.pageIndex + 1} of {position.pageCount} · {lastRead(position.updatedAt)}
        </p>
        <PageStrip
          className="mt-2.5"
          max={24}
          total={position.pageCount}
          done={position.pageIndex + 1}
          label={`Page ${position.pageIndex + 1} of ${position.pageCount}`}
        />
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
 * The ranking, as a row of covers with their numerals. Pressing one opens that title right under
 * the row, on a stage with its own cover behind it; pressing it again closes the stage. Nothing
 * opens or moves on its own.
 *
 * The stage keeps one height whatever title it shows (the name and the summary are clamped), so
 * the page under it holds still while the reader goes through the ranking.
 */
function Trending({ titles, library, onAdd, addingId, startOpen }: { titles: CatalogTitle[]; startOpen: boolean } & CatalogActions) {
  const shelf = useShelfScroll();
  // Undefined until the reader chooses. Until then the first title is open, unless their own
  // reading already leads the page.
  const [picked, setPicked] = useState<number | null | undefined>(undefined);
  const open = picked === undefined ? (startOpen && titles.length > 0 ? 0 : null) : picked;
  // What the stage holds. It keeps its last title while it closes, so it never empties on the way.
  const [held, setHeld] = useState(0);
  const shown = Math.min(open ?? held, titles.length - 1);
  // One Tab stop for the whole row; the arrow keys move along it.
  const [cursor, setCursor] = useState(0);
  const covers = useRef<(HTMLButtonElement | null)[]>([]);

  const title = titles[shown];
  if (!title) return null;

  const toggle = (position: number) => {
    setHeld(position);
    setPicked(open === position ? null : position);
  };

  const move = (event: KeyboardEvent<HTMLButtonElement>, position: number) => {
    const last = titles.length - 1;
    const next =
      event.key === 'ArrowRight' ? Math.min(last, position + 1) : event.key === 'ArrowLeft' ? Math.max(0, position - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? last : null;
    if (next === null) return;
    event.preventDefault();
    covers.current[next]?.focus();
  };

  const entry = library.get(title.id);

  return (
    <section aria-labelledby="trending-heading" className="emerge">
      <div className="mb-6 flex items-center gap-4">
        <h2 id="trending-heading" className={cn(headingClass, 'mr-auto')}>
          Trending now
        </h2>
        <Link to="/browse?sort=trending" className={cn(seeAllClass, 'px-2')}>
          See all
        </Link>
        <ShelfArrows shelf={shelf} />
      </div>

      {/* The padding above leaves room for the ring around the open cover. */}
      <PosterShelf shelf={shelf} label="Trending titles, in order. Press one to open it below." className="shelf-rank -mt-2 pt-2">
        {titles.map((item, position) => {
          const isOpen = position === open;
          return (
            <li key={item.id}>
              <button
                ref={(node) => {
                  covers.current[position] = node;
                }}
                type="button"
                aria-expanded={isOpen}
                aria-controls="open-title"
                tabIndex={position === cursor ? 0 : -1}
                onFocus={() => setCursor(position)}
                onKeyDown={(event) => move(event, position)}
                onClick={() => toggle(position)}
                className="rank group pressable rounded-cover text-left outline-offset-4"
              >
                <span className="rank-n tabular" data-wide={position >= 9 || undefined}>
                  {position + 1}
                </span>
                {/* The open cover wears an amber ring. */}
                <span className={cn('block rounded-cover outline-2 outline-offset-3 transition-[outline-color] duration-150', isOpen ? 'outline-accent' : 'outline-transparent')}>
                  <Cover
                    src={item.coverUrl}
                    name={item.name}
                    tint={item.coverColor}
                    eager={position < 6}
                    className="transition-[filter] duration-150 group-hover:brightness-110"
                  />
                </span>
                <span
                  className={cn(
                    'col-start-2 mt-3 line-clamp-2 text-sm leading-snug font-semibold transition-colors duration-150',
                    isOpen ? 'text-ink' : 'text-ink-2 group-hover:text-ink',
                  )}
                >
                  {item.name}
                </span>
              </button>
            </li>
          );
        })}
      </PosterShelf>

      <div id="open-title" className="reveal" data-open={open !== null}>
        {/* This padding is the gap between the row and the stage. */}
        <div className="pt-6">
          <div className="stage relative isolate overflow-hidden rounded-sheet bg-layer">
            <div aria-hidden="true" className="art">
              <Art key={title.id} src={title.coverUrl} />
            </div>
            <article key={title.id} aria-labelledby="open-title-name" className="swap flex flex-col gap-4 p-5 pt-32 sm:px-7 sm:pb-7 xl:max-w-[60%] xl:p-9">
              {/* Two lines tall whatever the name, so the stage never changes height between titles. */}
              <h3 id="open-title-name" className="display flex min-h-[4.25rem] items-end text-2xl sm:min-h-[5rem] sm:text-3xl xl:min-h-[6.25rem] xl:text-4xl">
                <Link to={titlePath(title.id)} className="line-clamp-2 rounded-sm">
                  {title.name}
                </Link>
              </h3>

              <div className="min-w-0">
                <FactLine className="tabular text-md font-medium" facts={[`No. ${shown + 1}`, ...catalogFacts(title, ['format', 'year', 'status', 'score'])]} />
                <p className="min-h-[1.5rem] truncate text-md text-ink-2">{title.genres.slice(0, 4).join(', ')}</p>
              </div>

              <p className="line-clamp-3 min-h-[4.875rem] max-w-[34rem] text-md leading-relaxed text-ink-2">
                {title.description || 'The catalogue has no summary for this title.'}
              </p>

              <div className="mt-1 flex flex-col gap-3">
                <div className="flex flex-wrap gap-3">
                  <LibraryAction title={title} entry={entry} adding={addingId === title.id} onAdd={onAdd} />
                  <Link to={titlePath(title.id)} className={buttonClass({ size: 'lg' })}>
                    Details
                  </Link>
                </div>
                {/* Said beside the button, so nobody adds a title expecting chapters to come with it. */}
                <p className="text-base text-ink-2">{entry ? `In your library, on ${SHELF_LABEL[entry.shelf]}.` : 'Chapters are not included. You read your own files.'}</p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * How reading works here, said once at full size: the chapters are the reader's files. Shown
 * until the reader has chapters of their own, with the next step for where they are.
 */
function OwnFiles({ signedIn }: { signedIn: boolean }) {
  const config = useConfig();
  const sample = useSampleTitles();
  const location = useLocation();
  const from = { from: location.pathname + location.search };
  const formats = config.data?.acceptedExtensions.map((extension) => extension.replace('.', '').toUpperCase()).join(', ');

  return (
    <section aria-labelledby="own-files-heading" className="emerge grid gap-x-12 gap-y-6 py-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end lg:py-10">
      <div className="min-w-0">
        <h2 id="own-files-heading" className="display text-3xl sm:text-4xl xl:text-5xl">
          Read your own files
        </h2>
        <p className="mt-4 max-w-[36rem] text-md leading-relaxed text-ink-2">
          PANEL does not come with chapters. Import the files you own and they open in the reader, with your place saved in every chapter.
          {formats ? ` Accepted files: ${formats}.` : ''}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 xs:flex-row">
          {signedIn ? (
            <>
              <Link to="/import" className={buttonClass({ variant: 'primary', size: 'lg' })}>
                <Upload aria-hidden="true" className="size-4.5" />
                Import files
              </Link>
              <Button size="lg" loading={sample.loading} onClick={sample.load}>
                Load sample titles
              </Button>
            </>
          ) : (
            <>
              <Link to="/sign-up" state={from} className={buttonClass({ variant: 'primary', size: 'lg' })}>
                Create account
              </Link>
              <Link to="/sign-in" state={from} className={buttonClass({ size: 'lg' })}>
                Sign in
              </Link>
            </>
          )}
        </div>
        <p className="text-base text-ink-2">
          {signedIn ? 'Sample titles are invented series with drawn pages, for trying the reader.' : 'An account is free. Your files are stored privately under it.'}
        </p>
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
    <section aria-labelledby="popular-heading" className="emerge">
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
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
    <section aria-labelledby="lists-heading" className="emerge">
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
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
                  'pressable -mx-2 grid items-center gap-3 rounded-control px-2 py-2.5 hover:bg-layer',
                  ranked ? 'grid-cols-[1.5rem_2.5rem_minmax(0,1fr)_auto]' : 'grid-cols-[2.5rem_minmax(0,1fr)_auto]',
                )}
              >
                {ranked && <span className="tabular text-center text-md font-title text-ink-3">{position + 1}</span>}
                <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} className="rounded-sm" />
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold">{title.name}</span>
                  <span className="tabular block truncate text-sm text-ink-3">
                    {key === 'recentlyCompleted'
                      ? [FORMAT_LABEL[title.format], title.chapterCount ? `${title.chapterCount} chapters` : null].filter(Boolean).join(' · ')
                      : catalogMeta(title, ['format', 'year'])}
                  </span>
                </span>
                {title.score ? <span className="tabular text-base font-semibold text-ink-2">{scoreLabel(title.score)}</span> : null}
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
          <dt className="text-base text-ink-2">{item.label}</dt>
          <dd className="tabular text-2xl font-title">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Holds the shape of the page while the catalogue loads, so nothing jumps when it arrives. */
function CatalogSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the catalogue" className="flex flex-col gap-14 lg:gap-20">
      <div>
        <Skeleton className="mb-5 h-[2.125rem] w-48 rounded-md" />
        {/* The numerals are known before the titles are, so they hold the row's real spacing. */}
        <div aria-hidden="true" className="shelf shelf-rank overflow-hidden">
          {Array.from({ length: 9 }, (_, index) => (
            <div key={index} className="rank">
              <span className="rank-n tabular">{index + 1}</span>
              <Skeleton className="aspect-[2/3] rounded-cover" />
              <Skeleton className="col-start-2 mt-3 h-9 w-4/5 rounded-md" />
            </div>
          ))}
        </div>
        {/* The open stage's own heights: its text rows plus padding. */}
        <Skeleton className="mt-6 h-[31rem] rounded-sheet xl:h-[27rem]" />
      </div>
      <div>
        <Skeleton className="mb-5 h-7 w-44 rounded-md" />
        <div className="shelf overflow-hidden">
          {Array.from({ length: 9 }, (_, index) => (
            <Skeleton key={index} className="aspect-[2/3] rounded-cover" />
          ))}
        </div>
      </div>
    </div>
  );
}
