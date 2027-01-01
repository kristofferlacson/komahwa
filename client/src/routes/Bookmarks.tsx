import { Link } from 'react-router';
import { BookmarkX } from 'lucide-react';
import { toast } from 'sonner';
import type { Bookmark } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { errorMessage } from '@/lib/api.ts';
import { chapterLabel, lastRead, plural } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { useBookmarks, useSetBookmark } from '@/lib/queries.ts';
import { buttonClass, IconButton } from '@/components/Button.tsx';
import { Cover, MatureMark } from '@/components/Cover.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/States.tsx';

// The Library's grid, so a marked page is the size of a cover there.
const gridClass = 'grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(9.25rem,1fr))] sm:gap-x-5';

/** Every page the reader marked, as pictures, a title at a time. Each opens the reader on its page. */
export function Bookmarks() {
  useDocumentTitle('Bookmarks');
  const query = useBookmarks();
  const set = useSetBookmark();
  const marks = query.data?.bookmarks ?? [];
  // The list comes newest first, so the titles are in the order they were last marked.
  const byTitle = new Map<string, Bookmark[]>();
  for (const mark of marks) byTitle.set(mark.titleId, [...(byTitle.get(mark.titleId) ?? []), mark]);

  const change = (mark: Bookmark, on: boolean) =>
    set.mutate({ chapterId: mark.chapterId, pageIndex: mark.pageIndex, on }, { onError: (error) => toast.error(errorMessage(error)) });
  // Removing takes one press, so it can be taken back.
  const remove = (mark: Bookmark) => {
    change(mark, false);
    toast('Bookmark removed.', { action: { label: 'Undo', onClick: () => change(mark, true) } });
  };

  return (
    <Page className="flex flex-col gap-8">
      <header>
        <h1 className="display text-3xl sm:text-4xl">Bookmarks</h1>
        {marks.length > 0 && (
          <p className="tabular mt-2 text-base text-ink-2">
            {plural(marks.length, 'page')} in {plural(byTitle.size, 'title')}
          </p>
        )}
      </header>

      {query.isPending ? (
        <div aria-busy="true" aria-label="Loading your bookmarks" className={gridClass}>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index}>
              <Skeleton className="aspect-[2/3]" />
              <Skeleton className="mt-2.5 h-4 w-3/5 rounded-md" />
              <Skeleton className="mt-1.5 h-3 w-2/5 rounded-md" />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : marks.length === 0 ? (
        <EmptyState
          title="No bookmarks yet"
          actions={
            <Link to="/library" className={buttonClass()}>
              Open Library
            </Link>
          }
        >
          <p>While you read, press the bookmark button to mark the page you are on. Every page you mark is kept here.</p>
        </EmptyState>
      ) : (
        [...byTitle].map(([titleId, pages]) => (
          <section key={titleId} aria-labelledby={`marks-${titleId}`}>
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 id={`marks-${titleId}`} className="display min-w-0 text-xl sm:text-2xl">
                {pages[0]?.titleName} <MatureMark maturity={pages[0]?.maturity ?? 'general'} className="ml-1 align-middle" />
              </h2>
              <Link to={`/library?title=${titleId}`} className="shrink-0 text-base font-semibold text-ink-2 transition-colors duration-150 hover:text-ink">
                Open in Library
              </Link>
            </div>
            <ul className={gridClass}>
              {pages.map((mark) => (
                <MarkedPage key={mark.id} mark={mark} onRemove={() => remove(mark)} />
              ))}
            </ul>
          </section>
        ))
      )}
    </Page>
  );
}

function MarkedPage({ mark, onRemove }: { mark: Bookmark; onRemove: () => void }) {
  const page = mark.pageIndex + 1;
  const chapter = chapterLabel(mark.chapterNumber);
  return (
    <li className="group relative">
      <Link to={`/read/${mark.chapterId}?page=${page}`} className="pressable block rounded-cover">
        {/* A manhwa page is a tall strip: its top is what the reader marked. */}
        {/* shortcut: pages at the source come at full size; give the page proxy a small variant once a gallery is slow to fill. */}
        <Cover src={mark.imageUrl} name={`${chapter}, page ${page}`} className="[&>img]:object-top" />
        <p className="mt-2.5 pr-10 text-sm leading-snug font-semibold">{chapter}</p>
        <p className="tabular mt-1 pr-10 text-xs text-ink-3">
          Page {page} · {lastRead(mark.createdAt)}
        </p>
      </Link>
      <IconButton label={`Remove the bookmark on ${chapter}, page ${page}`} onClick={onRemove} className="absolute -right-2 bottom-0">
        <BookmarkX aria-hidden="true" className="size-4.5" />
      </IconButton>
    </li>
  );
}
