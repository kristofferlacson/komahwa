import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Check, ExternalLink, Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { CatalogChaptersResponse, CatalogTitleDetail, TitleDetail } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { ApiError, errorMessage } from '@/lib/api.ts';
import { useAccount } from '@/lib/auth.ts';
import { catalogFacts, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { chapterLabel, plural, SHELF_LABEL } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { useAddFromCatalog, useCatalogChapters, useCatalogLink, useCatalogTitle } from '@/lib/queries.ts';
import { Button, buttonClass } from '@/components/Button.tsx';
import { Art, CatalogNote, FactLine, LibraryAction, Poster, PosterShelf, Rating, ShelfArrows, useShelfScroll } from '@/components/Catalog.tsx';
import { Cover } from '@/components/Cover.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/States.tsx';

const textLink = 'font-semibold text-ink underline decoration-ink-off decoration-2 underline-offset-4 transition-colors duration-150 hover:decoration-ink';

/** One catalogue title: what it is, and its chapters to read. */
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
  const source = useCatalogChapters(title.id);
  const { open, opening } = useOpenChapter(title, entry);
  const first = source.data?.chapters[0];
  const chapterTotal = entry?.chapters.length || source.data?.chapters.length || 0;
  const credits =
    title.author && title.artist && title.author !== title.artist
      ? [`Story by ${title.author}`, `Art by ${title.artist}`]
      : title.author || title.artist
        ? [`By ${title.author ?? title.artist}`]
        : [];
  // A banner is wide, so it stays a band across the top at every width. Without one the cover is the
  // picture, and on wide screens it stands at the right as on Home, so the words keep to the left.
  const wide = title.bannerUrl !== null;

  return (
    <>
      {/* The title's hero: its artwork runs edge to edge behind the words, and from 768px it starts under the floating bar. */}
      <div className="stage relative isolate md:-mt-[4.25rem]">
        <div
          aria-hidden="true"
          data-wide={wide || undefined}
          className="art [--art-band:16rem] [--art-clear:26%] [--art-foot:42%] [--art-full:72%] sm:[--art-band:18rem] md:[--art-band:21rem] lg:[--art-band:23rem]"
        >
          <Art src={title.bannerUrl ?? title.coverUrl} />
        </div>

        <header
          className={cn(
            // On a phone the cover takes close to half the width: it is the picture people know a series by.
            'rise mx-auto grid w-full max-w-[88rem] grid-cols-[minmax(0,min(44%,13rem))_minmax(0,1fr)] items-end gap-x-4 gap-y-4 px-4 pt-36 pb-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:grid-rows-[1fr_auto_auto] sm:gap-x-7 sm:px-6 sm:pt-44 md:pt-56 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-10 lg:px-10 lg:pt-60 lg:pb-3',
            !wide && 'xl:grid-cols-[15rem_minmax(0,34rem)]',
          )}
        >
          <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} eager className="sm:row-span-3" />

          <div className="min-w-0">
            <h1 className="display text-2xl text-balance sm:text-3xl lg:text-4xl">{title.name}</h1>
            {title.originalName && <p className="mt-1.5 text-md text-ink-2">{title.originalName}</p>}
          </div>

          {/* Everything the catalogue can say about the title in two lines, the rating first. */}
          <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
            <div className="flex flex-wrap items-baseline gap-x-3 text-md">
              <Rating score={title.score} className="text-lg" />
              <FactLine
                className="tabular font-medium"
                facts={[
                  ...catalogFacts(title, ['format', 'status', 'year']),
                  title.chapterCount ? plural(title.chapterCount, 'chapter') : null,
                  // Steps aside on a phone, where it would be the one fact left over on a second line.
                  title.volumeCount ? { text: plural(title.volumeCount, 'volume'), className: 'max-sm:hidden' } : null,
                ]}
              />
            </div>
            <FactLine className="text-md text-ink-2" facts={[...credits, title.popularity > 0 ? `On ${title.popularity.toLocaleString()} reading lists` : null]} />
            {title.genres.length > 0 && (
              <ul aria-label="Genres" className="mt-4 flex flex-wrap gap-1.5">
                {title.genres.map((genre) => (
                  <li key={genre}>
                    <GenreLink genre={genre} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="col-span-2 flex flex-col gap-3 pt-1 sm:col-span-1 sm:col-start-2">
            {entry && (
              <p className="flex items-center gap-1.5 text-base font-medium">
                <Check aria-hidden="true" className="size-4" />
                In your library, on {SHELF_LABEL[entry.shelf]}
              </p>
            )}
            <div className="flex flex-col gap-3 xs:flex-row">
              {entry ? (
                <>
                  <LibraryAction title={title} entry={entry} adding={false} onAdd={add} />
                  {(entry.position || entry.chapterCount > 0) && (
                    <Link to={`/library?title=${entry.id}`} className={buttonClass({ size: 'lg' })}>
                      Open in library
                    </Link>
                  )}
                </>
              ) : (
                <>
                  {/* Always here, so the row does not rearrange when the chapter list arrives. */}
                  <Button
                    variant="primary"
                    size="lg"
                    loading={source.isPending || (first !== undefined && opening === first.number)}
                    disabled={!first}
                    onClick={() => first && open(first.number)}
                  >
                    Start reading
                  </Button>
                  <Button size="lg" loading={addingId === title.id} onClick={(event) => add(title, event.currentTarget)}>
                    <Plus aria-hidden="true" className="size-4.5" />
                    Add to Library
                  </Button>
                </>
              )}
            </div>
            {/* Said beside the button, so a greyed-out "Start reading" explains itself. */}
            {!entry && source.data && !first && <p className="text-base text-ink-2">{nothingToRead(source.data)}</p>}
          </div>
        </header>
      </div>

      <Page className="flex flex-col gap-10 lg:gap-12">
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="flex min-w-0 flex-col gap-10">
            <Block title="About">
              {title.description ? (
                <Summary text={title.description} />
              ) : (
                <p className="text-base text-ink-3">The catalogue has no summary for this title.</p>
              )}
            </Block>

            <Block title="Chapters" count={chapterTotal}>
              <Chapters entry={entry} source={source} open={open} opening={opening} />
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
    </>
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

function Block({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-title">
        {title}
        {count ? <span className="tabular ml-2 font-medium text-ink-3">{count.toLocaleString()}</span> : null}
      </h2>
      {children}
    </section>
  );
}

/** Why there is nothing to read, in the one sentence that fits what the source said. */
function nothingToRead(data: CatalogChaptersResponse): string {
  if (!data.source) return 'None of the chapter sources lists this title, so there is nothing to read here yet.';
  if (data.externalCount > 0) {
    return `${data.source.name} only links to this title's ${plural(data.externalCount, 'chapter')} on the publisher's own site, so they cannot be read here.`;
  }
  return `${data.source.name} has no English chapters of this title right now.`;
}

/**
 * Opens a chapter by its number. Without an account it opens straight from the catalogue and
 * nothing is saved. With one, a title that is not in the library yet is added first, because the
 * library is where the reader's place in it is kept.
 */
function useOpenChapter(title: CatalogTitleDetail, entry: TitleDetail | null) {
  const { signedIn } = useAccount();
  const navigate = useNavigate();
  const adder = useAddFromCatalog();
  const [opening, setOpening] = useState<number | null>(null);

  const open = (number: number) => {
    if (!signedIn) {
      void navigate(`/title/${title.id}/read/${number}`);
      return;
    }
    const go = (detail: TitleDetail) => {
      const chapter = detail.chapters.find((candidate) => candidate.number === number);
      if (chapter) void navigate(`/read/${chapter.id}`);
      else toast.error('That chapter could not be opened. Try again in a moment.');
    };
    if (entry) {
      go(entry);
      return;
    }
    setOpening(number);
    adder.mutate(title.id, {
      onSuccess: (data) => go(data.title),
      onError: (error) => toast.error(errorMessage(error)),
      onSettled: () => setOpening(null),
    });
  };

  return { open, opening };
}

/** Shown at first. A long series would otherwise push everything under the list off the page. */
const CHAPTERS_SHOWN = 30;

interface ChaptersProps {
  entry: TitleDetail | null;
  source: ReturnType<typeof useCatalogChapters>;
  open: (number: number) => void;
  opening: number | null;
}

/**
 * The title's chapters, newest first. The reader's own rows carry their progress; until the title
 * is in their library, the source's list stands in and opening a chapter adds the title.
 */
function Chapters({ entry, source, open, opening }: ChaptersProps) {
  const [all, setAll] = useState(false);
  const mine = entry?.chapters ?? [];

  if (mine.length === 0) {
    if (source.isPending) {
      return (
        <div aria-busy="true" aria-label="Loading chapters" className="flex max-w-[46rem] flex-col gap-2">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-11 rounded-control" />
          ))}
        </div>
      );
    }
    if (source.isError) return <ErrorState className="max-w-[46rem]" error={source.error} onRetry={() => void source.refetch()} />;
    if (source.data.chapters.length === 0) {
      return (
        <div className="max-w-[46rem] space-y-2 text-md leading-relaxed text-ink-2">
          <p>{nothingToRead(source.data)}</p>
          {source.data.source && (
            <a href={source.data.source.url} target="_blank" rel="noreferrer" className={cn(textLink, 'inline-flex items-center gap-1.5 text-base')}>
              This title on {source.data.source.name}
              <ExternalLink aria-hidden="true" className="size-3.5" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      );
    }
  }

  const groups = new Map(source.data?.chapters.map((chapter) => [chapter.number, chapter.group]));
  const rows = (mine.length > 0 ? mine : (source.data?.chapters ?? [])).toReversed();
  const shown = all ? rows : rows.slice(0, CHAPTERS_SHOWN);
  const rowClass = 'pressable -mx-2 grid w-[calc(100%+1rem)] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-control px-2 py-3 text-left hover:bg-layer';

  return (
    <div className="max-w-[46rem] xl:max-w-none">
      {/* Filled row by row, so showing all of them only adds rows below and nothing already on screen moves. */}
      <ul className="grid gap-x-10 xl:grid-cols-2">
        {shown.map((chapter) => {
          const own = 'id' in chapter ? chapter : null;
          const current = own !== null && entry?.position?.chapterId === own.id;
          const done = !own ? 0 : own.read ? own.pageCount : current && entry?.position ? entry.position.pageIndex + 1 : Math.round((own.percent / 100) * own.pageCount);
          const state = own?.read ? 'Read' : done > 0 ? `Page ${done} of ${chapter.pageCount}` : plural(chapter.pageCount, 'page');
          const group = groups.get(chapter.number);
          const body = (
            <>
              <span className="truncate text-base font-semibold">{chapterLabel(chapter.number, chapter.name)}</span>
              <span className={cn('tabular flex items-center gap-1 text-sm', own?.read ? 'text-ink-2' : 'text-ink-3')}>
                {own?.read && <Check aria-hidden="true" className="size-4 text-accent" />}
                {state}
              </span>
              {group && <span className="col-span-2 truncate text-sm text-ink-3">{group}</span>}
              {own && done > 0 && !own.read && <PageStrip className="col-span-2 mt-1.5 h-1" max={24} total={own.pageCount} done={done} label={state} />}
            </>
          );
          return (
            <li key={chapter.number} className="border-b border-line-soft">
              {own ? (
                <Link to={`/read/${own.id}`} className={rowClass}>
                  {body}
                </Link>
              ) : (
                <button type="button" disabled={opening !== null} aria-busy={opening === chapter.number || undefined} onClick={() => open(chapter.number)} className={rowClass}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {rows.length > CHAPTERS_SHOWN && !all && (
        <Button className="mt-4" onClick={() => setAll(true)}>
          Show all {rows.length} chapters
        </Button>
      )}
      {source.data?.source && (
        <p className="mt-4 text-sm leading-relaxed text-ink-3">
          Chapters are read from{' '}
          <a href={source.data.source.url} target="_blank" rel="noreferrer" className="font-semibold text-ink-2 underline decoration-ink-off underline-offset-4 transition-colors duration-150 hover:text-ink">
            {source.data.source.name}
          </a>
          .{source.data.chapters.some((chapter) => chapter.group) && ' Each one names the group that translated it.'}
          {source.data.externalCount > 0 && ` ${plural(source.data.externalCount, 'more chapter')} can only be read on the publisher's own site.`}
        </p>
      )}
    </div>
  );
}

function TitleSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading the title"
      className="grid grid-cols-[minmax(0,min(44%,13rem))_minmax(0,1fr)] items-end gap-x-4 pt-30 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-7 sm:pt-38 md:pt-33 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-10 lg:pt-34"
    >
      <Skeleton className="aspect-[2/3] rounded-cover" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-9 w-3/4 max-w-md rounded-md" />
        <Skeleton className="h-4 w-1/2 max-w-xs rounded-md" />
        <Skeleton className="mt-3 hidden h-12 w-56 rounded-full sm:block" />
      </div>
    </div>
  );
}
