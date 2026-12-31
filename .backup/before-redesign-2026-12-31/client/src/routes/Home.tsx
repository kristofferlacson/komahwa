import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Upload } from 'lucide-react';
import { CATALOG_GENRES } from '@shared/contract.ts';
import type { CatalogHomeResponse, CatalogTitle, Format, HomeResponse, TitleSummary } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { useAccount } from '@/lib/auth.ts';
import { catalogFacts, catalogMeta, sheetStyle, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import type { AddToLibrary } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { sheetColor } from '@/lib/color.ts';
import { useCoverColor } from '@/lib/cover-color.ts';
import { chapterNumber, firstName, FORMAT_LABEL, greeting, lastRead, readingTime, scoreLabel, SHELF_LABEL } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { useCatalogHome, useConfig, useHome } from '@/lib/queries.ts';
import { useSampleTitles } from '@/lib/sample.ts';
import { Button, buttonClass } from '@/components/Button.tsx';
import { CatalogNote, FactLine, LibraryAction, PillChoice, pillClass, Poster, PosterShelf, SearchBox, ShelfArrows, titlePath, useShelfScroll } from '@/components/Catalog.tsx';
import { Cover } from '@/components/Cover.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { ErrorState, Skeleton } from '@/components/States.tsx';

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
  // What leads the page depends on whether the reader has something to go back to. The catalogue
  // waits for that answer, so it never opens one way and then rearranges itself.
  const settling = pending || (signedIn && personal.isPending);
  // Someone with chapters of their own knows how reading works here; everyone else is told.
  const ownChapters = signedIn && (reading.length > 0 || (personal.data?.recentlyAdded ?? []).some((title) => title.chapterCount > 0));

  return (
    <Page className="flex flex-col gap-12 lg:gap-16">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-4">
        {/*
          The whole premise, before anything is pressed: the catalogue is open, the reading is your
          own files. Held empty while the session is checked, so a reader never sees it flash by.
        */}
        <h1 className={cn('mr-auto min-w-0 basis-full text-2xl font-title lg:basis-auto', pending && 'invisible')}>
          {signedIn ? `${greeting()}${name ? `, ${name}` : ''}` : 'Find any series. Read it from your own files.'}
        </h1>
        <SearchBox className="min-w-0 flex-1 basis-56 lg:flex-none lg:basis-80" />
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

      {catalog.isPending || settling ? (
        <CatalogSkeleton />
      ) : catalog.isError ? (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      ) : (
        <>
          <Trending titles={catalog.data.trending} library={library} onAdd={add} addingId={addingId} startOpen={reading.length === 0} />
          <Popular data={catalog.data} library={library} onAdd={add} addingId={addingId} />
          {/* A shelf apart from the open title's sheet, so two sheets never sit back to back. */}
          {!ownChapters && <OwnFiles signedIn={signedIn} />}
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

const headingClass = 'text-xl font-title';
const seeAllClass = 'text-base font-semibold text-ink-2 transition-colors duration-150 hover:text-ink';

function Section({ title, link, children }: SectionProps) {
  return (
    <section>
      <div className="mb-5 flex items-baseline justify-between gap-4">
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
 * Where the reader stopped, first on the page, on a sheet the colour of that title's cover. The
 * title they were last in leads; the next two sit beside it on the same sheet.
 */
function Resume({ titles }: { titles: TitleSummary[] }) {
  const [lead, ...rest] = titles;
  // The reader's own titles carry no colour, so it is read from the cover.
  const color = useCoverColor(lead?.coverUrl ?? null);
  if (!lead) return null;
  return (
    <Section title="Continue reading" link={{ to: '/library', label: 'Open library' }}>
      <div className={cn('sheet grid rounded-sheet', rest.length > 0 && 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]')} style={sheetStyle(color)}>
        <ResumeLead title={lead} />
        {rest.length > 0 && (
          <ul className="flex flex-col justify-center gap-1 border-t border-(--sheet-line) p-3 sm:p-5 lg:border-t-0 lg:border-l lg:p-6">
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
      className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-5 gap-y-5 p-5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-x-7 sm:p-7 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-x-9 lg:p-9"
    >
      {/* The button is the way in; the cover is a second one for a mouse or a finger. */}
      <Link to={to} tabIndex={-1} aria-hidden="true" className="rounded-cover sm:row-span-2">
        <Cover src={title.coverUrl} name={title.name} isSample={false} eager />
      </Link>
      <div className="min-w-0 sm:self-end">
        <h3 id="resume-name" className="line-clamp-2 text-2xl font-title sm:text-3xl lg:text-4xl">
          {title.name}
        </h3>
        <p className="tabular mt-2 text-md">
          Chapter {chapter} · {page} · Last read {lastRead(position.updatedAt)}
        </p>
        <PageStrip className="mt-4 max-w-md" total={position.pageCount} done={position.pageIndex + 1} label={page} />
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
      className="pressable grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-4 rounded-control p-2 hover:bg-(--btn2-bg-hover)"
    >
      <Cover src={title.coverUrl} name={title.name} isSample={false} />
      <div className="min-w-0">
        <p className="truncate text-md font-semibold">{title.name}</p>
        <p className="tabular on-sheet-2 truncate text-base">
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
 * The ranking, as a row of covers. Pressing one opens that title right under the row, on a sheet
 * the colour of its cover; pressing it again closes the sheet. Nothing opens or moves on its own.
 *
 * The sheet keeps one height whatever title it shows (the name and the summary are clamped), so
 * the page under it holds still while the reader goes through the ranking.
 */
function Trending({ titles, library, onAdd, addingId, startOpen }: { titles: CatalogTitle[]; startOpen: boolean } & CatalogActions) {
  const shelf = useShelfScroll();
  const { ref: row, measure } = shelf;
  // Undefined until the reader chooses. Until then the first title is open, unless their own
  // reading already leads the page.
  const [picked, setPicked] = useState<number | null | undefined>(undefined);
  const open = picked === undefined ? (startOpen && titles.length > 0 ? 0 : null) : picked;
  // What the sheet holds. It keeps its last title while it closes, so it never empties on the way.
  const [held, setHeld] = useState(0);
  const shown = Math.min(open ?? held, titles.length - 1);
  // One Tab stop for the whole row; the arrow keys move along it.
  const [cursor, setCursor] = useState(0);

  const covers = useRef<(HTMLButtonElement | null)[]>([]);
  const sheet = useRef<HTMLDivElement>(null);
  const notch = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const title = titles[shown];
  // The catalogue names a colour for most covers. For the rest it is read from the cover itself.
  const color = useCoverColor(title?.coverUrl ?? null, title?.coverColor ?? null);
  const mark = sheetColor(color) ?? 'var(--color-stock)';

  /**
   * Puts the notch under the open cover. While the row is scrolling it follows the cover exactly;
   * when another cover is chosen it slides there.
   */
  const place = useCallback(
    (following: boolean) => {
      const node = notch.current;
      const frame = sheet.current?.getBoundingClientRect();
      const cover = open === null ? null : covers.current[open]?.getBoundingClientRect();
      if (!node || !frame) return;
      if (!cover) {
        node.style.opacity = '0';
        return;
      }
      const centre = cover.left + cover.width / 2 - frame.left;
      const inset = 22;
      // The first placement has nowhere to slide from.
      if (following || !placed.current) node.dataset.tracking = '';
      else delete node.dataset.tracking;
      node.style.transform = `translateX(${Math.round(Math.min(frame.width - inset, Math.max(inset, centre)))}px) rotate(45deg)`;
      // A cover scrolled out of the row has nothing for the notch to point at.
      node.style.opacity = centre >= inset && centre <= frame.width - inset ? '1' : '0';
      placed.current = true;
    },
    [open],
  );

  useLayoutEffect(() => place(false), [place]);

  useEffect(() => {
    const node = row.current;
    if (!node) return;
    const sync = () => {
      measure();
      place(true);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [row, measure, place]);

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
    <section aria-labelledby="trending-heading">
      <div className="mb-5 flex items-center gap-4">
        <h2 id="trending-heading" className={cn(headingClass, 'mr-auto')}>
          Trending now
        </h2>
        <Link to="/browse?sort=trending" className={cn(seeAllClass, 'px-2')}>
          See all
        </Link>
        <ShelfArrows shelf={shelf} />
      </div>

      {/* The vertical padding leaves room for the ring around the open cover. */}
      <ul
        ref={row}
        onScroll={() => {
          measure();
          place(true);
        }}
        aria-label="Trending titles, in order. Press one to open it below."
        className="shelf shelf-rank shelf-scroll -my-2 py-2"
      >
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
                className="group pressable block w-full rounded-cover text-left outline-offset-4"
              >
                {/* The open cover wears a ring in its own sheet's colour. */}
                <span
                  className={cn('block rounded-cover outline-2 outline-offset-3 transition-[outline-color] duration-150', !isOpen && 'outline-transparent')}
                  style={isOpen ? { outlineColor: mark } : undefined}
                >
                  <Cover
                    src={item.coverUrl}
                    name={item.name}
                    tint={item.coverColor}
                    eager={position < 8}
                    className="transition-[filter] duration-150 group-hover:brightness-110"
                  />
                </span>
                <span className="mt-3 flex gap-2.5">
                  <span className={cn('tabular text-xl font-title transition-colors duration-150', !isOpen && 'text-ink-3')} style={isOpen ? { color: mark } : undefined}>
                    {position + 1}
                  </span>
                  <span
                    className={cn(
                      'line-clamp-2 min-w-0 pt-0.5 text-sm leading-snug font-semibold transition-colors duration-150',
                      isOpen ? 'text-ink' : 'text-ink-2 group-hover:text-ink',
                    )}
                  >
                    {item.name}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div id="open-title" className="reveal" data-open={open !== null}>
        {/* This padding is the gap between the row and the sheet; the notch sits in it. */}
        <div className="pt-6">
          <div ref={sheet} className="sheet relative rounded-sheet" style={sheetStyle(color)}>
            <span ref={notch} aria-hidden="true" className="notch" />
            <article
              key={title.id}
              aria-labelledby="open-title-name"
              className="swap grid gap-x-12 gap-y-4 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[1fr_auto] lg:gap-y-5 lg:p-9"
            >
              {/* Two lines tall whatever the name, so the sheet never changes height between titles. */}
              <h3
                id="open-title-name"
                className="line-clamp-2 min-h-[4.25rem] text-2xl font-title sm:min-h-[5rem] sm:text-3xl lg:min-h-[6.25rem] lg:text-4xl 3xl:min-h-[7.75rem] 3xl:text-5xl"
              >
                <Link to={titlePath(title.id)} className="rounded-sm">
                  {title.name}
                </Link>
              </h3>

              <div className="min-w-0 lg:row-start-2">
                <FactLine className="tabular text-md font-medium" facts={[`No. ${shown + 1}`, ...catalogFacts(title, ['format', 'year', 'status', 'score'])]} />
                <p className="on-sheet-2 min-h-[1.5rem] truncate text-md">{title.genres.slice(0, 4).join(', ')}</p>
              </div>

              {/* Not stretched to the row: a taller box would show a line past the clamp. */}
              <p className="on-sheet-2 line-clamp-3 min-h-[4.875rem] max-w-[38rem] self-start text-md leading-relaxed lg:col-start-2 lg:row-start-1 lg:line-clamp-4 lg:min-h-[6.5rem]">
                {title.description || 'The catalogue has no summary for this title.'}
              </p>

              <div className="flex flex-col gap-3 lg:col-start-2 lg:row-start-2">
                <div className="flex flex-col gap-3 xs:flex-row">
                  <LibraryAction title={title} entry={entry} adding={addingId === title.id} onAdd={onAdd} />
                  <Link to={titlePath(title.id)} className={buttonClass({ size: 'lg' })}>
                    Details
                  </Link>
                </div>
                {/* Said beside the button, so nobody adds a title expecting chapters to come with it. */}
                <p className="on-sheet-2 text-base">{entry ? `In your library, on ${SHELF_LABEL[entry.shelf]}.` : 'Chapters are not included. You read your own files.'}</p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * How reading works here, said by PANEL on its own sheet: the chapters are the reader's files.
 * Shown until the reader has chapters of their own, with the next step for where they are.
 */
function OwnFiles({ signedIn }: { signedIn: boolean }) {
  const config = useConfig();
  const sample = useSampleTitles();
  const location = useLocation();
  const from = { from: location.pathname + location.search };
  const formats = config.data?.acceptedExtensions.map((extension) => extension.replace('.', '').toUpperCase()).join(', ');

  return (
    <section
      aria-labelledby="own-files-heading"
      className="sheet sheet-house grid gap-x-12 gap-y-6 rounded-sheet p-5 sm:p-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end lg:p-9"
    >
      <div className="min-w-0">
        <h2 id="own-files-heading" className="text-2xl font-title sm:text-3xl">
          Read your own files
        </h2>
        <p className="mt-3 max-w-[36rem] text-md leading-relaxed">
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
        <p className="on-sheet-2 text-base">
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
    <section aria-labelledby="popular-heading">
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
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
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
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
    <div aria-busy="true" aria-label="Loading the catalogue" className="flex flex-col gap-12 lg:gap-16">
      <div>
        <Skeleton className="mb-5 h-7 w-40 rounded-md" />
        <div className="shelf shelf-rank overflow-hidden">
          {Array.from({ length: 10 }, (_, index) => (
            <div key={index}>
              <Skeleton className="aspect-[2/3] rounded-cover" />
              <Skeleton className="mt-3 h-9 w-4/5 rounded-md" />
            </div>
          ))}
        </div>
        {/* The open sheet's own heights: its text rows plus padding. */}
        <Skeleton className="mt-6 h-[24.5rem] rounded-sheet xs:h-[21.5rem] sm:h-[24rem] lg:h-[18.5rem] 3xl:h-[20rem]" />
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

