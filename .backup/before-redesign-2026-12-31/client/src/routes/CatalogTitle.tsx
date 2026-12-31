import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { Check, ExternalLink } from 'lucide-react';
import type { CatalogTitleDetail, TitleDetail } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { ApiError } from '@/lib/api.ts';
import { useAccount } from '@/lib/auth.ts';
import { catalogFacts, sheetStyle, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import { useCoverColor } from '@/lib/cover-color.ts';
import { cn } from '@/lib/cn.ts';
import { chapterLabel, plural, scoreLabel, SHELF_LABEL } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { useCatalogLink, useCatalogTitle, useConfig } from '@/lib/queries.ts';
import { buttonClass } from '@/components/Button.tsx';
import { CatalogNote, FactLine, LibraryAction, Poster, PosterShelf, ShelfArrows, useShelfScroll } from '@/components/Catalog.tsx';
import { Cover } from '@/components/Cover.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/States.tsx';

const textLink = 'font-semibold text-ink underline decoration-ink-off decoration-2 underline-offset-4 transition-colors duration-150 hover:decoration-ink';

/** One catalogue title: what it is, and the reader's own chapters of it if they have imported any. */
export function CatalogTitlePage() {
  const params = useParams();
  const id = /^\d{1,10}$/.test(params.catalogId ?? '') ? Number(params.catalogId) : null;
  const { signedIn } = useAccount();
  const catalog = useCatalogTitle(id);
  const link = useCatalogLink(id, signedIn);
  useDocumentTitle(catalog.data?.title.name ?? 'Title');

  const missing = id === null || (catalog.error instanceof ApiError && catalog.error.status === 404);
  if (missing) {
    return (
      <Page>
        <EmptyState
          pageHeading
          title="This title is not in the catalogue"
          actions={
            <Link to="/browse" className={buttonClass({ variant: 'primary' })}>
              Browse titles
            </Link>
          }
        >
          <p>The address may be mistyped, or the title is one PANEL does not list.</p>
        </EmptyState>
      </Page>
    );
  }
  if (catalog.isPending) {
    return (
      <Page>
        <TitleSkeleton />
      </Page>
    );
  }
  if (catalog.isError) {
    return (
      <Page>
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      </Page>
    );
  }

  // Keyed by id, so going from one title to a similar one starts the page fresh at the top.
  return <TitleView key={catalog.data.title.id} title={catalog.data.title} entry={signedIn ? (link.data?.title ?? null) : null} />;
}

function TitleView({ title, entry }: { title: CatalogTitleDetail; entry: TitleDetail | null }) {
  const { add, addingId } = useAddToLibrary();
  const library = useLibraryIndex();
  const similar = useShelfScroll();
  // The catalogue names a colour for most covers. For the rest it is read from the cover itself.
  const color = useCoverColor(title.coverUrl, title.coverColor);
  const credits =
    title.author && title.artist && title.author !== title.artist
      ? [`Story by ${title.author}`, `Art by ${title.artist}`]
      : title.author || title.artist
        ? [`By ${title.author ?? title.artist}`]
        : [];

  // Everything the catalogue can count about a title, in one row. Each fact is said once on the page.
  const figures: { label: string; value: string }[] = [
    ...(title.score ? [{ label: 'Reader score', value: scoreLabel(title.score) }] : []),
    ...(title.popularity > 0 ? [{ label: 'On reading lists', value: title.popularity.toLocaleString() }] : []),
    ...(title.chapterCount ? [{ label: 'Chapters published', value: title.chapterCount.toLocaleString() }] : []),
    ...(title.volumeCount ? [{ label: 'Volumes', value: title.volumeCount.toLocaleString() }] : []),
  ];

  return (
    <Page className="flex flex-col gap-10 lg:gap-12">
      {/* The title's own sheet: stock the colour of its cover, printed in black ink. */}
      <header
        className="sheet grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-4 gap-y-5 rounded-sheet p-5 sm:grid-cols-[12.5rem_minmax(0,1fr)] sm:grid-rows-[auto_auto_auto_1fr] sm:gap-x-7 sm:p-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-10 lg:p-9 min-[90rem]:grid-cols-[17rem_minmax(0,1fr)]"
        style={sheetStyle(color)}
      >
        <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} eager className="self-start sm:row-span-4" />

        <div className="min-w-0">
          <h1 className="text-2xl font-title sm:text-3xl lg:text-4xl">{title.name}</h1>
          {title.originalName && <p className="on-sheet-2 mt-1.5 text-md">{title.originalName}</p>}
          <FactLine className="tabular mt-3 text-md font-medium" facts={catalogFacts(title, ['format', 'status', 'year'])} />
          <FactLine className="on-sheet-2 text-md" facts={credits} />
        </div>

        {title.genres.length > 0 && (
          <ul aria-label="Genres" className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1 sm:col-start-2">
            {title.genres.map((genre) => (
              <li key={genre}>
                <GenreLink genre={genre} />
              </li>
            ))}
          </ul>
        )}

        {figures.length > 0 && (
          <dl className="col-span-2 flex flex-wrap gap-x-9 gap-y-3 sm:col-span-1 sm:col-start-2 sm:pt-2">
            {figures.map((figure) => (
              <div key={figure.label} className="flex flex-col-reverse gap-0.5">
                <dt className="on-sheet-2 text-base">{figure.label}</dt>
                <dd className="tabular text-2xl font-title">{figure.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="col-span-2 flex flex-col gap-3 sm:col-span-1 sm:col-start-2 sm:self-end">
          {entry && (
            <p className="flex items-center gap-1.5 text-base font-medium">
              <Check aria-hidden="true" className="size-4" />
              In your library, on {SHELF_LABEL[entry.shelf]}
            </p>
          )}
          <div className="flex flex-col gap-3 xs:flex-row">
            <LibraryAction title={title} entry={entry} adding={addingId === title.id} onAdd={add} />
            {entry && (
              <Link to={`/library?title=${entry.id}`} className={buttonClass({ size: 'lg' })}>
                Open in library
              </Link>
            )}
          </div>
          {/* Said beside the button, so nobody adds a title expecting chapters to come with it. */}
          {!entry && <p className="on-sheet-2 text-base">Chapters are not included. You read your own files after importing them.</p>}
        </div>
      </header>

      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <Block title="About">
            {title.description ? (
              <Summary text={title.description} />
            ) : (
              <p className="text-base text-ink-3">The catalogue has no summary for this title.</p>
            )}
          </Block>

          <Block title="Chapters">
            <Chapters title={title} entry={entry} />
          </Block>
        </div>

        <aside aria-label="More about this title" className="flex min-w-0 flex-col gap-6">
          {title.tags.length > 0 && (
            <div>
              <h2 className="mb-3 text-lg font-title">Themes</h2>
              <p className="text-base leading-relaxed text-ink-2">{title.tags.join(', ')}</p>
            </div>
          )}
          <a href={title.sourceUrl} target="_blank" rel="noreferrer" className={cn(textLink, 'inline-flex items-center gap-1.5 self-start text-base')}>
            This title on AniList
            <ExternalLink aria-hidden="true" className="size-3.5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </aside>
      </div>

      {title.similar.length > 0 && (
        <section aria-labelledby="similar-heading">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="similar-heading" className="text-lg font-title">
              Readers also recommend
            </h2>
            <ShelfArrows shelf={similar} />
          </div>
          <PosterShelf shelf={similar} label="Readers also recommend">
            {title.similar.map((other) => (
              <li key={other.id}>
                <Poster title={other} inLibrary={library.has(other.id)} adding={addingId === other.id} onAdd={add} />
              </li>
            ))}
          </PosterShelf>
        </section>
      )}

      <CatalogNote />
    </Page>
  );
}

/** Longer than this and the summary opens folded, so the chapters are not pushed far down the page. */
const LONG_SUMMARY = 700;

function Summary({ text }: { text: string }) {
  const long = text.length > LONG_SUMMARY;
  const [open, setOpen] = useState(false);
  const paragraphs = text.split('\n\n');
  // Folded, the text runs as one block so the cut lands at a line, not between paragraphs.
  return (
    <div className="max-w-[46rem]">
      <div id="summary-text" className={cn('space-y-4 text-md leading-relaxed text-ink-2', long && !open && 'line-clamp-6')}>
        {long && !open ? <p>{paragraphs.join(' ')}</p> : paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls="summary-text"
          onClick={() => setOpen((value) => !value)}
          className={cn(textLink, 'mt-3 rounded-md text-base')}
        >
          {open ? 'Show less' : 'Read the full summary'}
        </button>
      )}
    </div>
  );
}

function GenreLink({ genre }: { genre: string }) {
  return (
    <Link
      to={`/browse?genre=${encodeURIComponent(genre)}`}
      className="pressable flex h-9 items-center rounded-full border border-(--btn2-line) px-3.5 text-sm font-semibold hover:bg-(--btn2-bg-hover) md:h-8"
    >
      {genre}
    </Link>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-title">{title}</h2>
      {children}
    </section>
  );
}

/**
 * PANEL holds no chapters of its own. This block says so plainly, then shows the reader's own
 * imported chapters once there are any.
 */
function Chapters({ title, entry }: { title: CatalogTitleDetail; entry: TitleDetail | null }) {
  const { signedIn } = useAccount();
  const config = useConfig();
  const formats = config.data?.acceptedExtensions.map((extension) => extension.replace('.', '').toUpperCase()).join(', ');
  const accepted = formats ? ` Accepted files: ${formats}.` : '';

  if (!entry) {
    return (
      <div className="max-w-[46rem] space-y-2 text-md leading-relaxed text-ink-2">
        <p>PANEL does not come with chapters. It reads the files you own.</p>
        <p>
          Add {title.name} to your library, then import your files and they appear here, ready to read.{accepted}
        </p>
        {!signedIn && (
          <p>
            A library needs a free account.{' '}
            <Link to="/sign-up" state={{ from: `/title/${title.id}` }} className={textLink}>
              Create one
            </Link>{' '}
            or{' '}
            <Link to="/sign-in" state={{ from: `/title/${title.id}` }} className={textLink}>
              sign in
            </Link>
            .
          </p>
        )}
      </div>
    );
  }

  if (entry.chapters.length === 0) {
    return (
      <div className="max-w-[46rem] space-y-2 text-md leading-relaxed text-ink-2">
        <p>No chapters imported yet. Import the files you own and they appear here, ready to read.{accepted}</p>
      </div>
    );
  }

  return (
    <>
      <ul className="max-w-[46rem]">
        {entry.chapters.map((chapter) => {
          const current = entry.position?.chapterId === chapter.id;
          const done = chapter.read ? chapter.pageCount : current && entry.position ? entry.position.pageIndex + 1 : Math.round((chapter.percent / 100) * chapter.pageCount);
          const state = chapter.read ? 'Read' : done > 0 ? `Page ${done} of ${chapter.pageCount}` : plural(chapter.pageCount, 'page');
          return (
            <li key={chapter.id} className="border-b border-line-soft">
              <Link to={`/read/${chapter.id}`} className="pressable -mx-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 rounded-control px-2 py-3 hover:bg-layer">
                <span className="truncate text-base font-semibold">{chapterLabel(chapter.number, chapter.name)}</span>
                <span className="tabular text-sm text-ink-2">{state}</span>
                {done > 0 && !chapter.read && <PageStrip className="col-span-2 h-1" total={chapter.pageCount} done={done} label={state} />}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-base text-ink-2">
        These are the chapters you imported.{' '}
        <Link to={`/import?title=${entry.id}`} className={textLink}>
          Import another
        </Link>
      </p>
    </>
  );
}

function TitleSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the title" className="flex flex-col gap-10">
      <Skeleton className="h-[17rem] rounded-sheet sm:h-[22.25rem] lg:h-[26.5rem] min-[90rem]:h-[29.5rem]" />
      <div className="flex max-w-[46rem] flex-col gap-3">
        <Skeleton className="h-6 w-28 rounded-md" />
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-11/12 rounded-md" />
        <Skeleton className="h-4 w-3/4 rounded-md" />
      </div>
    </div>
  );
}
