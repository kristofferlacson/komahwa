import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { useIsFetching } from '@tanstack/react-query';
import { CircleAlert, Play } from 'lucide-react';
import type { CatalogTitle, TitleSummary } from '@shared/contract.ts';
import { errorMessage } from '@/lib/api.ts';
import { useAccount } from '@/lib/auth.ts';
import { catalogMeta, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import { findTitles, unfinished } from '@/lib/library.ts';
import { shows, useMature } from '@/lib/mature.ts';
import { keys, useAdds, useTitles } from '@/lib/queries.ts';
import { closeLibraryDrawer, useLibraryDrawer } from '@/lib/store.ts';
import { Button, buttonClass, Spinner } from './Button.tsx';
import { ContinueRow, ContinueRowSkeleton } from './ContinueRow.tsx';
import { Cover } from './Cover.tsx';
import { InspectorDrawer } from './Overlays.tsx';
import { EmptyState, ErrorState } from './States.tsx';

/**
 * The library within reach of every page: where the reader stopped in each series, a press away from
 * going on. It opens from the navigation, and after "Add to Library" to confirm what was added.
 * Rendered once, in the app shell.
 */
export function LibraryDrawer() {
  const { open, place } = useLibraryDrawer();
  // Any way out of the page, and every link in the drawer is one, puts it away.
  const { key } = useLocation();
  useEffect(() => closeLibraryDrawer, [key]);
  return (
    <InspectorDrawer
      open={open}
      onOpenChange={closeLibraryDrawer}
      title="Your library"
      // The button that added a title is gone once it did. The keyboard goes on from what took its place.
      finalFocus={() => (place?.isConnected && place.querySelector<HTMLElement>('a, button:enabled')) || true}
    >
      <Contents />
    </InspectorDrawer>
  );
}

function Contents() {
  const added = useLibraryDrawer((state) => state.added);
  const { signedIn, pending } = useAccount();
  const { level } = useMature();
  const { data, error, refetch } = useTitles();

  if (!signedIn && !pending) return <Visitor />;

  const library = data?.titles ?? [];
  // Like Home's own lists, it leaves out titles more mature than the reader chose to see. Those stay in the library.
  const titles = library.filter((title) => shows(level, title.maturity) && title.catalogId !== added?.id);
  const started = unfinished(titles);
  const rest = findTitles(titles).filter((title) => !started.includes(title));

  return (
    <div className="flex min-h-full flex-col gap-7 px-5 pt-6">
      {added && <Added title={added} />}
      {data ? (
        <>
          <Rows heading="Continue reading" titles={started} />
          <Rows heading={started.length > 0 || added ? 'Also in your library' : 'Your library'} titles={rest} />
          {library.length === 0 && !added && (
            <EmptyState
              className="pt-0"
              title="Nothing in your library yet"
              actions={
                <Link to="/browse" className={buttonClass({ variant: 'primary' })}>
                  Browse the catalogue
                </Link>
              }
            >
              <p>Add a series and it shows up here, with your place in it once you start reading.</p>
            </EmptyState>
          )}
        </>
      ) : error ? (
        <ErrorState className="pt-0" error={error} onRetry={() => void refetch()} />
      ) : (
        <div aria-busy="true" aria-label="Loading your library" className="-mx-2">
          {Array.from({ length: 5 }, (_, index) => (
            <ContinueRowSkeleton key={index} />
          ))}
        </div>
      )}
      {library.length > 0 && (
        // Stays in reach at the foot of the panel however long the list is.
        <div className="sticky bottom-0 z-[1] -mx-5 mt-auto border-t border-line-soft bg-layer px-5 py-3">
          <Link to="/library" className={buttonClass({ size: 'lg', block: true })}>
            Open library <span className="tabular text-ink-2">{library.length}</span>
          </Link>
        </div>
      )}
    </div>
  );
}

function Rows({ heading, titles }: { heading: string; titles: TitleSummary[] }) {
  if (titles.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 pr-12 text-lg font-title">{heading}</h2>
      <ul className="-mx-2">
        {titles.map((title) => (
          // A library can be hundreds of rows long. Those off screen cost nothing until they are scrolled to.
          <li key={title.id} className="[contain-intrinsic-size:auto_6.25rem] [content-visibility:auto]">
            <ContinueRow title={title} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The series that was just added, from the press of the button to its first chapter. If it could not be saved, it says so here. */
function Added({ title }: { title: CatalogTitle }) {
  const add = useAddToLibrary();
  const attempt = useAdds().findLast((one) => one.title.id === title.id);
  const entry = useLibraryIndex().get(title.id);
  const saved = Boolean(entry?.id);
  const failed = !entry && attempt?.status === 'error';
  // Chapters nobody had asked the sources for yet are being looked up.
  const looking = useIsFetching({ queryKey: keys.title(entry?.id ?? '') }) > 0;

  return (
    <section aria-labelledby="added-heading" className="border-b border-line-soft pb-6">
      <div role="status">
        <div key={failed ? 'failed' : saved ? 'saved' : 'saving'} className="swap flex items-center gap-2 pr-12">
          {failed ? (
            <CircleAlert aria-hidden="true" className="size-5 shrink-0 text-danger" />
          ) : saved ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-none stroke-accent stroke-3">
              <path d="M20 6 9 17l-5-5" pathLength="1" className="drawn" />
            </svg>
          ) : (
            <span className="grid size-5 shrink-0 place-items-center">
              <Spinner className="text-ink-2" />
            </span>
          )}
          <h2 id="added-heading" className="text-lg font-title">
            {failed ? 'Not added to your library' : saved ? 'Added to your library' : 'Adding to your library'}
          </h2>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4">
        <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} eager />
        <div className="flex min-w-0 flex-col items-start justify-between gap-3">
          <div className="w-full">
            <p className="line-clamp-2 text-md leading-snug font-semibold">{title.name}</p>
            <p className="mt-1 truncate text-base text-ink-2">{catalogMeta(title, ['mature', 'format', 'status'])}</p>
          </div>
          {failed ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-base text-danger">{errorMessage(attempt.error)}</p>
              <Button variant="primary" onClick={(event) => add(title, event.currentTarget)}>
                Try again
              </Button>
            </div>
          ) : saved && !entry?.nextChapterId && !looking ? (
            <p className="text-base text-ink-2">No chapters to read yet. They show up here once a source has them.</p>
          ) : entry?.nextChapterId ? (
            <Link to={`/read/${entry.nextChapterId}`} className={buttonClass({ variant: 'primary' })}>
              <Play aria-hidden="true" className="size-4 fill-current" />
              {entry.position ? 'Continue reading' : 'Start reading'}
            </Link>
          ) : (
            <Button variant="primary" loading>
              <Play aria-hidden="true" className="size-4 fill-current" />
              Start reading
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function Visitor() {
  const location = useLocation();
  const from = { from: location.pathname + location.search };
  return (
    <div className="px-5 pt-6">
      <EmptyState
        className="pt-0 [&>h2]:pr-10"
        title="Your library needs an account"
        actions={
          <>
            <Link to="/sign-up" state={from} className={buttonClass({ variant: 'primary' })}>
              Create account
            </Link>
            <Link to="/sign-in" state={from} className={buttonClass()}>
              Sign in
            </Link>
          </>
        }
      >
        <p>It keeps the series you follow and your place in every chapter, and this is where you pick up again. An account is free.</p>
      </EmptyState>
    </div>
  );
}
