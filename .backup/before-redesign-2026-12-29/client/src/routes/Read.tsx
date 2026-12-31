import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import type { ChapterDetail } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { api } from '@/lib/api.ts';
import { cn } from '@/lib/cn.ts';
import { chapterLabel } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { keys, useChapter, useTitle } from '@/lib/queries.ts';
import { buttonClass } from '@/components/Button.tsx';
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
  const query = useChapter(chapterId);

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
        <Link to="/library" className={buttonClass()}>
          Open Library
        </Link>
      </div>
    );
  }
  return <Reader key={query.data.chapter.id} chapter={query.data.chapter} />;
}

/**
 * The basic chapter view: every page stacked in order, position saved as you go.
 * Reading modes, zoom, and the settings panel replace this in the reader phase.
 */
function Reader({ chapter }: { chapter: ChapterDetail }) {
  useDocumentTitle(`${chapter.titleName}, ${chapterLabel(chapter.number)}`);
  const client = useQueryClient();
  const pages = chapter.pages;
  const lastIndex = Math.max(0, pages.length - 1);
  const startIndex = Math.min(chapter.position?.pageIndex ?? 0, lastIndex);

  const [current, setCurrent] = useState(startIndex);
  const pageNodes = useRef<(HTMLElement | null)[]>([]);
  const endNode = useRef<HTMLDivElement>(null);
  const latest = useRef({ pageIndex: startIndex, scrollRatio: 0, completed: false, seconds: 0 });

  // Page boxes are sized from their known dimensions, so the saved page is at its final offset at once.
  useLayoutEffect(() => {
    if (startIndex > 0) pageNodes.current[startIndex]?.scrollIntoView({ block: 'start' });
  }, [startIndex]);

  // Scroll depth is measured while the pages are on screen. By the time the reader unmounts,
  // the document already belongs to the next screen, so measuring then would save its depth.
  useEffect(() => {
    const measure = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      latest.current.scrollRatio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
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
    [chapter.id],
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
      // Leaving the reader: store the position, then let Home and Library pick it up.
      void save(true).then(() =>
        Promise.all([
          client.invalidateQueries({ queryKey: keys.home }),
          client.invalidateQueries({ queryKey: keys.allTitles }),
          client.invalidateQueries({ queryKey: keys.title(chapter.titleId) }),
        ]),
      );
    };
  }, [save, client, chapter.titleId]);

  const strip = chapter.format === 'MANHWA';

  return (
    <div className="min-h-dvh bg-ground">
      <header className="sticky top-0 z-20 border-b border-line-soft bg-ground">
        <div className="flex h-14 items-center gap-3 px-2 sm:px-4">
          <Link
            to={`/library?title=${chapter.titleId}`}
            aria-label={`Back to ${chapter.titleName} in your library`}
            className="pressable grid size-11 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-raised hover:text-ink"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base leading-tight font-bold">{chapter.titleName}</p>
            <p className="truncate text-sm leading-tight text-ink-2">{chapterLabel(chapter.number, chapter.name)}</p>
          </div>
          {pages.length > 0 && (
            <p className="tabular shrink-0 pr-2 text-base text-ink-2" aria-live="off">
              {current + 1} <span className="text-ink-3">/ {pages.length}</span>
            </p>
          )}
        </div>
        {pages.length > 0 && (
          <PageStrip className="h-1 gap-px px-0" max={48} total={pages.length} done={current + 1} label={`Page ${current + 1} of ${pages.length}`} />
        )}
      </header>

      {pages.length === 0 ? (
        <div className="mx-auto max-w-2xl px-4 py-12">
          <h1 className="text-xl font-extrabold tracking-tight">This chapter has no pages</h1>
          <p className="mt-2 text-md text-ink-2">Remove it from the title, then import the file again.</p>
        </div>
      ) : (
        <ol className={cn('mx-auto flex flex-col', strip ? 'max-w-[45rem]' : 'max-w-[56rem] gap-2 py-2')}>
          {pages.map((page, index) => (
            <li
              key={page.id}
              data-index={index}
              ref={(node) => {
                pageNodes.current[index] = node;
              }}
              className="scroll-mt-16 bg-card"
              style={{ aspectRatio: `${page.width} / ${page.height}` }}
            >
              <img
                src={page.url}
                alt={`Page ${index + 1}`}
                width={page.width}
                height={page.height}
                loading={Math.abs(index - startIndex) <= 1 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                className="block size-full"
              />
            </li>
          ))}
        </ol>
      )}

      <div ref={endNode} className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-14 text-center">
        <p className="text-lg font-extrabold tracking-tight">End of {chapterLabel(chapter.number).toLowerCase()}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {chapter.prevChapterId && (
            <Link to={`/read/${chapter.prevChapterId}`} className={buttonClass({ size: 'lg' })}>
              Previous chapter
            </Link>
          )}
          {chapter.nextChapterId ? (
            <Link to={`/read/${chapter.nextChapterId}`} className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Next chapter
            </Link>
          ) : (
            <Link to={`/library?title=${chapter.titleId}`} className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Back to {chapter.titleName}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
