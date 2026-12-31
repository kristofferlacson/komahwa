import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Check, ChevronLeft, ChevronRight, House, List } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import type { ChapterDetail } from '@shared/contract.ts';
import type { ReactNode } from 'react';
import { Page } from '@/app/AppShell.tsx';
import { api } from '@/lib/api.ts';
import { cn } from '@/lib/cn.ts';
import { chapterLabel, chapterNumber } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { useAccount } from '@/lib/auth.ts';
import { keys, useCatalogChapter, useCatalogChapters, useChapter, useTitle } from '@/lib/queries.ts';
import { Button, buttonClass } from '@/components/Button.tsx';
import { TextField } from '@/components/Field.tsx';
import { InspectorDrawer } from '@/components/Overlays.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { ErrorState, Skeleton } from '@/components/States.tsx';

/** "Read this title": resumes where the reader stopped, or opens the first chapter. */
export function ReadTitle() {
  const { titleId = '' } = useParams();
  const query = useTitle(titleId);

  if (query.isPending) {
    return (
      <Page>
        <Skeleton className="h-64 max-w-2xl" />
      </Page>
    );
  }
  if (query.isError) {
    return (
      <Page>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Page>
    );
  }
  const title = query.data.title;
  const chapterId = title.position?.chapterId ?? title.chapters[0]?.id;
  return <Navigate to={chapterId ? `/read/${chapterId}` : `/library?title=${title.id}`} replace />;
}

export function Read() {
  const { chapterId = '' } = useParams();
  return <Opened query={useChapter(chapterId)} />;
}

/** A chapter opened straight from the catalogue, without an account. Nothing about it is saved. */
export function ReadCatalog() {
  const { catalogId = '', number = '' } = useParams();
  const { signedIn, pending } = useAccount();
  const titlePath = `/title/${catalogId}`;
  const query = useCatalogChapter(catalogId, number, !pending && !signedIn);
  // A signed-in reader's place is kept in their library, so they open chapters from the title's page.
  if (signedIn) return <Navigate to={titlePath} replace />;
  return <Opened query={query} guest={titlePath} />;
}

/** The chapter once it has arrived, or what stands in for it. `guest` is the title's page, for a chapter read without an account. */
function Opened({ query, guest }: { query: ReturnType<typeof useChapter>; guest?: string }) {
  if (query.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading chapter" className="mx-auto flex max-w-[45rem] flex-col gap-2 px-0 py-16">
        <Skeleton className="aspect-[2/3] rounded-none" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        <div className="flex flex-wrap gap-3">
          <Link to={guest ?? '/library'} className={buttonClass()}>
            {guest ? 'Back to the title' : 'Open Library'}
          </Link>
          <Link to="/" className={buttonClass({ variant: 'ghost' })}>
            Home
          </Link>
        </div>
      </div>
    );
  }
  return <Reader key={query.data.chapter.id} chapter={query.data.chapter} guest={guest !== undefined} onReload={() => void query.refetch()} />;
}

/** A chapter that can be moved to: the reader's own, or one straight from the chapter source. */
interface ChapterChoice {
  id: string;
  number: number;
  name: string | null;
  read: boolean;
}

/** The title's chapters and its details page, for moving around from inside a chapter. */
function useTitleNav(chapter: ChapterDetail, guest: boolean) {
  // A guest's chapter is named by its number and its title by its catalogue id (see the contract).
  const mine = useTitle(guest ? null : chapter.titleId);
  const source = useCatalogChapters(guest ? Number(chapter.titleId) : 0, guest);
  const catalogId = guest ? chapter.titleId : mine.data?.title.catalogId;
  const chapters: ChapterChoice[] = guest
    ? (source.data?.chapters ?? []).map(({ number, name }) => ({ id: String(number), number, name, read: false }))
    : (mine.data?.title.chapters ?? []);
  return {
    chapters,
    list: guest ? source : mine,
    // A title from the catalogue has its page there. One without (a sample) has only its library entry.
    detailsPath: catalogId ? `/title/${catalogId}` : `/library?title=${chapter.titleId}`,
    chapterPath: (id: string) => (guest ? `/title/${chapter.titleId}/read/${id}` : `/read/${id}`),
  };
}

/**
 * The reading screen: every page stacked in order, position saved as you go. Manhwa is one
 * unbroken strip; manga keeps a gap between its pages. Two bars hold the way out and the way on:
 * home and the title's details above, the previous, next and any other chapter below. They step
 * aside on the way down the page and come back on the way up, or on a tap.
 */
function Reader({ chapter, guest, onReload }: { chapter: ChapterDetail; guest: boolean; onReload: () => void }) {
  useDocumentTitle(`${chapter.titleName}, ${chapterLabel(chapter.number)}`);
  const { chapters, list, detailsPath, chapterPath } = useTitleNav(chapter, guest);
  const client = useQueryClient();
  const pages = chapter.pages;
  const lastIndex = Math.max(0, pages.length - 1);
  const startIndex = Math.min(chapter.position?.pageIndex ?? 0, lastIndex);

  const [current, setCurrent] = useState(startIndex);
  const [barsHidden, setBarsHidden] = useState(false);
  const [picking, setPicking] = useState(false);
  // A page whose size the source did not give takes the image's shape once it has loaded.
  const [shapes, setShapes] = useState<Record<number, string>>({});
  const [failed, setFailed] = useState<ReadonlySet<number>>(new Set());
  const pageNodes = useRef<(HTMLElement | null)[]>([]);
  const endNode = useRef<HTMLDivElement>(null);
  const latest = useRef({ pageIndex: startIndex, scrollRatio: 0, completed: false, seconds: 0 });

  // Page boxes are sized from their known dimensions, so the saved page is at its final offset at once.
  // A chapter opened from another one starts at its top, wherever the last one was left.
  // shortcut: pages without a size from the source have none until loaded, so the saved page can drift where the browser does not anchor scrolling; fix with the real reader's paging.
  useLayoutEffect(() => {
    if (startIndex > 0) pageNodes.current[startIndex]?.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }, [startIndex]);

  // Scroll depth is measured while the pages are on screen. By the time the reader unmounts,
  // the document already belongs to the next screen, so measuring then would save its depth.
  useEffect(() => {
    let last = window.scrollY;
    const measure = () => {
      const depth = window.scrollY;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      latest.current.scrollRatio = scrollable > 0 ? Math.min(1, Math.max(0, depth / scrollable)) : 0;
      // A few pixels either way is a thumb resting, not a change of direction.
      if (Math.abs(depth - last) < 12) return;
      // The bars stay put at the top of the chapter and once its end has been reached.
      setBarsHidden(depth > last && depth > 80 && !latest.current.completed);
      last = depth;
    };
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, []);

  // The page crossing the middle of the screen is the current one.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset.index);
          if (Number.isInteger(index)) setCurrent(index);
        }
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    for (const node of pageNodes.current) if (node) observer.observe(node);
    const endObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          latest.current.completed = true;
          setCurrent(lastIndex);
          setBarsHidden(false);
        }
      },
      { threshold: 0.5 },
    );
    if (endNode.current) endObserver.observe(endNode.current);
    return () => {
      observer.disconnect();
      endObserver.disconnect();
    };
  }, [lastIndex]);

  const save = useCallback(
    (keepalive = false) => {
      // Without an account there is nowhere to keep a place.
      if (guest) return Promise.resolve();
      const state = latest.current;
      const seconds = Math.min(120, state.seconds);
      state.seconds -= seconds;
      return api
        .saveProgress(
          chapter.id,
          { pageIndex: state.pageIndex, scrollRatio: state.scrollRatio, completed: state.completed, secondsDelta: seconds },
          keepalive,
        )
        .catch(() => {
          // Keep the unsent seconds for the next attempt; the position is resent anyway.
          state.seconds += seconds;
        });
    },
    [chapter.id, guest],
  );

  // Save shortly after the page changes, so quick scrolling does not flood the server.
  useEffect(() => {
    latest.current.pageIndex = current;
    const timer = window.setTimeout(() => void save(), 1200);
    return () => window.clearTimeout(timer);
  }, [current, save]);

  // Count reading time only while the tab is actually visible.
  useEffect(() => {
    const tick = window.setInterval(() => {
      if (document.visibilityState === 'visible') latest.current.seconds += 5;
    }, 5000);
    const heartbeat = window.setInterval(() => void save(), 30_000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') void save(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onHide);
      // Leaving the reader: store the position, then let Home, Library and the title's page pick it up.
      void save(true).then(() =>
        Promise.all([
          client.invalidateQueries({ queryKey: keys.home }),
          client.invalidateQueries({ queryKey: keys.allTitles }),
          client.invalidateQueries({ queryKey: keys.title(chapter.titleId) }),
          client.invalidateQueries({ queryKey: ['catalog-link'] }),
        ]),
      );
    };
  }, [save, client, chapter.titleId]);

  const strip = chapter.format === 'MANHWA';
  // Shows the failed pages afresh, so the browser asks for them again.
  const reload = () => {
    setFailed(new Set());
    onReload();
  };

  return (
    <div className="min-h-dvh bg-ground pt-[calc(3.75rem+env(safe-area-inset-top,0px))]">
      <header data-hidden={barsHidden || undefined} className="reader-bar fixed inset-x-0 top-0 z-20 border-b border-line-soft bg-ground pt-[env(safe-area-inset-top,0px)]">
        <div className="flex h-14 items-center gap-2 px-2 sm:gap-3 sm:px-4">
          <Link to="/" aria-label="Home" title="Home" className="pressable grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-raised hover:text-ink">
            <House aria-hidden="true" className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base leading-tight font-semibold">{chapter.titleName}</h1>
            <p className="flex gap-2 text-sm leading-tight text-ink-2">
              <span className="truncate">{chapterLabel(chapter.number, chapter.name)}</span>
              {pages.length > 0 && (
                // Said by the strip below, so it is not read out twice.
                <span aria-hidden="true" className="tabular shrink-0 text-ink-3">
                  {current + 1} / {pages.length}
                </span>
              )}
            </p>
          </div>
          <Link to={detailsPath} aria-label={`Details of ${chapter.titleName}`} className={buttonClass({ className: 'max-sm:px-4' })}>
            Details
          </Link>
        </div>
        {pages.length > 0 && (
          <PageStrip className="h-1 gap-px px-0" max={48} total={pages.length} done={current + 1} label={`Page ${current + 1} of ${pages.length}`} />
        )}
      </header>

      {pages.length === 0 ? (
        <div className="mx-auto max-w-2xl px-4 py-12">
          <h2 className="text-xl font-title">This chapter has no pages</h2>
          <p className="mt-2 text-md text-ink-2">Nothing came back for it. Try again in a while, or pick another chapter.</p>
        </div>
      ) : (
        // A tap on the pages brings the bars back or puts them away. It is a shortcut only: the bars also return on the way up and for the keyboard.
        <ol
          className={cn('mx-auto flex flex-col', strip ? 'max-w-[45rem]' : 'max-w-[56rem] gap-2 py-2')}
          onClick={(event) => {
            if (!(event.target as Element).closest('button')) setBarsHidden((hidden) => !hidden);
          }}
        >
          {pages.map((page, index) => (
            <li
              key={page.id}
              data-index={index}
              ref={(node) => {
                pageNodes.current[index] = node;
              }}
              className="scroll-mt-16 bg-card"
              style={{ aspectRatio: page.width ? `${page.width} / ${page.height}` : (shapes[index] ?? '2 / 3') }}
            >
              {failed.has(index) ? (
                <div className="flex size-full flex-col items-center justify-center gap-4 p-6 text-center">
                  <p className="text-md text-ink-2">Page {index + 1} did not load.</p>
                  <Button onClick={reload}>Try again</Button>
                </div>
              ) : (
                <img
                  src={page.url}
                  alt={`Page ${index + 1}`}
                  width={page.width || undefined}
                  height={page.height || undefined}
                  loading={Math.abs(index - startIndex) <= 1 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                  onLoad={
                    page.width
                      ? undefined
                      : ({ currentTarget: image }) => setShapes((known) => ({ ...known, [index]: `${image.naturalWidth} / ${image.naturalHeight}` }))
                  }
                  onError={() => setFailed((known) => new Set(known).add(index))}
                  className="block size-full"
                />
              )}
            </li>
          ))}
        </ol>
      )}

      {/* Room is left under the last buttons for the bar that floats over the foot of the page. */}
      <div ref={endNode} className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 pt-14 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] text-center">
        <p className="text-lg font-title">End of {chapterLabel(chapter.number).toLowerCase()}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {chapter.prevChapterId && (
            <Link to={chapterPath(chapter.prevChapterId)} className={buttonClass({ size: 'lg' })}>
              Previous chapter
            </Link>
          )}
          {chapter.nextChapterId ? (
            <Link to={chapterPath(chapter.nextChapterId)} className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Next chapter
            </Link>
          ) : (
            <Link to={detailsPath} className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Back to {chapter.titleName}
            </Link>
          )}
        </div>
        {guest && (
          <p className="text-base text-ink-2">
            Your place is not saved.{' '}
            <Link
              to="/sign-up"
              state={{ from: detailsPath }}
              className="font-semibold text-ink underline decoration-ink-off decoration-2 underline-offset-4 transition-colors duration-150 hover:decoration-ink"
            >
              Create an account
            </Link>{' '}
            to keep it.
          </p>
        )}
      </div>

      <nav aria-label="Chapters" data-hidden={barsHidden || undefined} className="reader-bar pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] z-20">
        <div className="navbar pointer-events-auto mx-auto grid h-14 max-w-sm grid-cols-3 rounded-full p-1.5">
          <Step to={chapter.prevChapterId && chapterPath(chapter.prevChapterId)} label="Previous chapter">
            <ChevronLeft aria-hidden="true" className="size-5" />
            Prev
          </Step>
          <button type="button" onClick={() => setPicking(true)} className={STEP}>
            <List aria-hidden="true" className="size-4.5" />
            Chapters
          </button>
          <Step to={chapter.nextChapterId && chapterPath(chapter.nextChapterId)} label="Next chapter">
            Next
            <ChevronRight aria-hidden="true" className="size-5" />
          </Step>
        </div>
      </nav>

      <InspectorDrawer open={picking} onOpenChange={setPicking} title="Chapters">
        <ChapterPicker
          titleName={chapter.titleName}
          currentId={chapter.id}
          chapters={chapters}
          list={list}
          chapterPath={chapterPath}
          onPick={() => setPicking(false)}
        />
      </InspectorDrawer>
    </div>
  );
}

const STEP = 'pressable flex items-center justify-center gap-1.5 rounded-full text-base font-semibold text-ink hover:bg-white/10';

/** One step along the chapters. With nowhere to go it stays in place, switched off, so the bar keeps its shape. */
function Step({ to, label, children }: { to: string | null; label: string; children: ReactNode }) {
  if (!to) {
    return (
      <span role="link" aria-disabled="true" aria-label={label} className={cn(STEP, 'text-ink-off hover:bg-transparent')}>
        {children}
      </span>
    );
  }
  return (
    <Link to={to} aria-label={label} className={STEP}>
      {children}
    </Link>
  );
}

/** Past this many chapters, the list gets a field to type a chapter number into. */
const LONG_LIST = 30;

/**
 * Moves the list so the chapter being read sits in its middle. Only the list is moved:
 * `scrollIntoView` could move the page behind the sheet as well.
 */
function centreInList(row: HTMLElement | null) {
  const sheet = row?.closest('[role="dialog"]');
  let box = row?.parentElement;
  while (box && box !== sheet && box.scrollHeight <= box.clientHeight) box = box.parentElement;
  if (!row || !box || !sheet?.contains(box)) return;
  box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - (box.clientHeight - row.offsetHeight) / 2;
}

interface ChapterPickerProps {
  titleName: string;
  currentId: string;
  chapters: ChapterChoice[];
  /** The request the chapters come from, for its loading and failed states. */
  list: { isPending: boolean; isError: boolean; refetch: () => unknown };
  chapterPath: (id: string) => string;
  onPick: () => void;
}

/** Every chapter of the title, newest first, opening on the one being read. */
function ChapterPicker({ titleName, currentId, chapters, list, chapterPath, onPick }: ChapterPickerProps) {
  const [wanted, setWanted] = useState('');
  const rows = chapters.toReversed().filter((choice) => chapterNumber(choice.number).startsWith(wanted.trim()));

  return (
    <div className="flex flex-col px-5 pb-5">
      {/* Stays in place while the list moves under it, so the way to another chapter is always at hand. */}
      <div className="sticky top-0 z-[1] -mx-5 flex flex-col gap-3 bg-layer px-5 pt-6 pb-3">
        {/* The sheet's close button sits over the top right corner. */}
        <div className="pr-12">
          <h2 className="text-lg font-title">Chapters</h2>
          <p className="truncate text-base text-ink-2">{titleName}</p>
        </div>
        {chapters.length > LONG_LIST && (
          <TextField
            label="Go to chapter"
            placeholder="Chapter number"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            value={wanted}
            onChange={(event) => setWanted(event.target.value)}
          />
        )}
      </div>
      {list.isPending ? (
        <div aria-busy="true" aria-label="Loading chapters" className="flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-11" />
          ))}
        </div>
      ) : list.isError ? (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p className="text-md leading-relaxed text-ink-2">The chapter list did not load. Prev and Next still work.</p>
          <Button onClick={() => void list.refetch()}>Try again</Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="text-md leading-relaxed text-ink-2">{wanted.trim() ? `No chapter number starts with “${wanted.trim()}”.` : 'This title has no other chapters to read yet.'}</p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {rows.map((choice) => {
            const here = choice.id === currentId;
            return (
              <li key={choice.id}>
                <Link
                  to={chapterPath(choice.id)}
                  ref={here ? centreInList : undefined}
                  aria-current={here ? 'page' : undefined}
                  onClick={onPick}
                  className={cn(
                    'pressable flex min-h-11 items-center justify-between gap-4 rounded-control px-3 py-2.5 hover:bg-raised',
                    here && 'bg-raised',
                  )}
                >
                  <span className={cn('truncate text-base font-semibold', choice.read && !here && 'text-ink-2')}>{chapterLabel(choice.number, choice.name)}</span>
                  {here ? (
                    <span className="shrink-0 text-sm font-semibold text-accent">Reading</span>
                  ) : (
                    choice.read && (
                      <span className="flex shrink-0 items-center gap-1 text-sm text-ink-2">
                        <Check aria-hidden="true" className="size-4 text-accent" />
                        Read
                      </span>
                    )
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
