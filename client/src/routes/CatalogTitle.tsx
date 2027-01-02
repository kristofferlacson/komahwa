import { Fragment, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Check, ExternalLink, Play, Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { CatalogChaptersResponse, CatalogTitleDetail, ChapterSummary, MatureLevel, SourceChapter, TitleDetail } from '@shared/contract.ts';
import { Page, PageMessage } from '@/app/AppShell.tsx';
import { api, ApiError, errorMessage } from '@/lib/api.ts';
import { useAccount } from '@/lib/auth.ts';
import { catalogFacts, useAddToLibrary, useLibraryIndex } from '@/lib/catalog.ts';
import { cn } from '@/lib/cn.ts';
import { chapterNumber, lastRead, plural, SHELF_LABEL } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { findChapters } from '@/lib/library.ts';
import { useAddFromCatalog, useCatalogChapters, useCatalogTitle, usePatchTitle, useReadyChapter, useSourcePick, useTitle, useTitles } from '@/lib/queries.ts';
import { usePrefs } from '@/lib/store.ts';
import { Button, buttonClass } from '@/components/Button.tsx';
import { Art, CatalogNote, ChapterSearch, FactLine, LibraryAction, Poster, PosterShelf, Rating, ShelfArrows, useShelfScroll } from '@/components/Catalog.tsx';
import { Cover, MatureMark } from '@/components/Cover.tsx';
import { SelectControl } from '@/components/Field.tsx';
import { askAge } from '@/components/MatureDialog.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { ErrorState, Skeleton } from '@/components/States.tsx';

/** Where an element stands in the billboard's entrance: each beat arrives a moment after the last. */
const beat = (index: number) => ({ '--i': index }) as CSSProperties;

const textLink = 'font-semibold text-ink underline decoration-ink-off decoration-2 underline-offset-4 transition-colors duration-150 hover:decoration-ink';

/** One catalogue title: what it is, and its chapters to read. */
export function CatalogTitlePage() {
  const params = useParams();
  const id = /^\d{1,10}$/.test(params.catalogId ?? '') ? Number(params.catalogId) : null;
  const catalog = useCatalogTitle(id);
  // Asked for along with the title and not after it: each takes about as long as the other.
  useCatalogChapters(id ?? 0, useSourcePick(id ?? 0), id !== null);
  useDocumentTitle(catalog.data?.title.name ?? 'Title');
  // A mature title the reader has not said yes to: the question is asked over the page while it waits.
  const asking = catalog.error instanceof ApiError && catalog.error.code === 'MATURE_HIDDEN' ? (catalog.error.fields.mature as MatureLevel) : null;
  useEffect(() => {
    if (asking) askAge({ level: asking });
  }, [asking]);

  const missing = id === null || (catalog.error instanceof ApiError && catalog.error.status === 404);
  if (missing) {
    return (
      <PageMessage
        title="This title is not in the catalogue"
        actions={
          <Link to="/browse" className={buttonClass({ variant: 'primary', size: 'lg' })}>
            Browse titles
          </Link>
        }
      >
        <p>The address may be mistyped, or the title is one Komahwa does not list.</p>
      </PageMessage>
    );
  }
  if (catalog.isPending || asking) {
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
  return <TitleView key={catalog.data.title.id} title={catalog.data.title} partial={catalog.isPlaceholderData} />;
}

interface TitleViewProps {
  title: CatalogTitleDetail;
  /** The title is only what the list it was opened from said of it. The rest is on its way. */
  partial: boolean;
}

function TitleView({ title, partial }: TitleViewProps) {
  const { signedIn, pending } = useAccount();
  const add = useAddToLibrary();
  const library = useLibraryIndex();
  const similar = useShelfScroll();
  // What the library's list has of the title is there at once, and is all the top of the page needs. Its chapters follow.
  const copy = library.get(title.id);
  const own = useTitle(copy?.id || null);
  const entry = copy?.id ? own.data?.title : undefined;
  // False while it is not known yet whether the reader has the title.
  const titles = useTitles();
  const settled = signedIn ? !titles.isPending : !pending;
  // A title in the library keeps the source it is read from with the reader's account. Any other keeps the choice in this browser.
  const chosen = useSourcePick(title.id);
  const pick = entry?.source ?? chosen;
  const patch = usePatchTitle(copy?.id ?? '');
  const choose = (key: string) =>
    copy?.id ? patch.mutate({ source: key }, { onError: (error) => toast.error(errorMessage(error)) }) : usePrefs.getState().setSource(title.id, key);
  const source = useCatalogChapters(title.id, pick);
  const { open, opening } = useOpenChapter(title, entry);
  const first = source.data?.chapters[0];
  // The chapter behind the main button is fetched ahead, so that the press is answered at once.
  const next = copy?.nextChapterId;
  useReadyChapter(next ?? (settled && first ? String(first.number) : null), next ? undefined : String(title.id));
  // When the sources turn out to have more chapters than the library, opening the title again adds them to it.
  const listed = source.data?.chapters.length ?? 0;
  const have = entry?.chapterCount;
  const { refetch } = own;
  useEffect(() => {
    if (have !== undefined && listed > have) void refetch();
  }, [refetch, have, listed]);
  const creator = title.author ?? title.artist;
  const about: { term: string; value: string; half?: boolean }[] = [
    ...(title.author && title.artist && title.author !== title.artist
      ? [
          { term: 'Story', value: title.author, half: true },
          { term: 'Art', value: title.artist, half: true },
        ]
      : creator
        ? [{ term: 'Creator', value: creator }]
        : []),
    ...(title.popularity > 0 ? [{ term: 'Popularity', value: `On ${title.popularity.toLocaleString()} reading lists` }] : []),
    // Last, since a list does not tell these: they come in under the rest and move nothing.
    ...(title.otherNames.length > 0 ? [{ term: 'Also called', value: title.otherNames.join(', ') }] : []),
    ...(title.tags.length > 0 ? [{ term: 'Themes', value: title.tags.join(', ') }] : []),
  ];
  // A long name steps down a size, so it stays a headline.
  const long = title.name.length > 28;

  return (
    <>
      {/* The title's billboard: its banner runs edge to edge behind, the cover stands in front of it, and everything said about the title is one column beside the cover. From 768px it starts under the floating bar. */}
      <div className="stage relative isolate md:-mt-[4.25rem]">
        <div
          aria-hidden="true"
          data-wide
          className={cn(
            'art [--art-band:22rem] [--art-clear:8%] [--art-full:80%] sm:[--art-band:24rem] sm:[--art-clear:14%] sm:[--art-full:94%] md:[--art-band:27rem] lg:[--art-band:30rem]',
            // Without a banner the cover stands in behind itself, held back so the one in front leads.
            !title.bannerUrl && 'opacity-50',
          )}
        >
          <Art src={partial ? null : (title.bannerUrl ?? title.coverUrl)} />
        </div>

        <header className="mx-auto grid w-full max-w-[88rem] gap-x-7 px-4 pt-20 pb-2 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-start sm:px-6 sm:pt-28 md:pt-40 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-10 lg:px-10">
          {/* On a phone the cover stands alone in the middle, large: it is the picture people know a series by. */}
          <Cover src={title.coverUrl} name={title.name} tint={title.coverColor} eager className="rise mx-auto w-[54%] max-w-[15rem] shadow-panel sm:w-full sm:max-w-none" />

          <div className="mt-6 flex max-w-[46rem] min-w-0 flex-col sm:mt-0">
            <div className="rise">
              <h1 className={cn('display over-art -mt-[0.14em] text-balance', long ? 'text-2xl sm:text-3xl lg:text-4xl xl:text-5xl' : 'text-3xl sm:text-4xl lg:text-5xl xl:text-6xl')}>{title.name}</h1>
              {title.originalName && <p className="over-art mt-2 text-md text-ink-2">{title.originalName}</p>}
            </div>

            {/* What kind of thing it is, in one line, the rating first. Only a mature title's mark comes before it. */}
            <div className="rise over-art mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-md" style={beat(1)}>
              <MatureMark maturity={title.maturity} className="self-center" />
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

            <div className="rise mt-6 flex flex-col gap-3" style={beat(2)}>
              {copy && (
                <p className="flex items-center gap-1.5 text-base font-medium">
                  <Check aria-hidden="true" className="size-4" />
                  In your library, on {SHELF_LABEL[copy.shelf]}
                </p>
              )}
              {/* Full width under the thumb on a phone, side by side from 640px. */}
              <div className="flex flex-col gap-3 sm:flex-row">
                {copy?.id ? (
                  <LibraryAction title={title} entry={copy} onAdd={add} />
                ) : (
                  // Always here, so the row does not rearrange when the chapter list arrives.
                  <Button
                    variant="primary"
                    size="lg"
                    loading={!settled || source.isPending || (first !== undefined && opening === first.number)}
                    disabled={!first}
                    onClick={() => first && void open(first.number)}
                  >
                    <Play aria-hidden="true" className="size-4 fill-current" />
                    Start reading
                  </Button>
                )}
                {!copy ? (
                  <Button size="lg" onClick={(event) => add(title, event.currentTarget)}>
                    <Plus aria-hidden="true" className="size-4.5" />
                    Add to Library
                  </Button>
                ) : !copy.id ? (
                  // It is on its way in, and looks the part already. There is nothing to open until it is there.
                  <Button size="lg" disabled aria-busy>
                    Open in library
                  </Button>
                ) : (
                  copy.nextChapterId && (
                    <Link to={`/library?title=${copy.id}`} className={buttonClass({ size: 'lg' })}>
                      Open in library
                    </Link>
                  )
                )}
              </div>
              {/* Said beside the button, so a greyed-out "Start reading" explains itself. */}
              {!copy && source.data && !first && <p className="text-base text-ink-2">{nothingToRead(source.data)}</p>}
            </div>

            {/* Last in the column, so unfolding the summary moves nothing above it. */}
            <div className="rise mt-7" style={beat(3)}>
              {title.description ? <Summary text={title.description} /> : <p className="text-base text-ink-3">The catalogue has no summary for this title.</p>}
              {title.genres.length > 0 && (
                <p className="mt-4 text-base leading-relaxed">
                  <span className="text-ink-3">Genres: </span>
                  {title.genres.map((genre, index) => (
                    <Fragment key={genre}>
                      {index > 0 && ', '}
                      {/* The padding gives a finger more to land on without moving the line. */}
                      <Link to={`/browse?genre=${encodeURIComponent(genre)}`} className="rounded-sm py-2 font-medium underline-offset-4 hover:underline">
                        {genre}
                      </Link>
                    </Fragment>
                  ))}
                </p>
              )}
            </div>
          </div>
        </header>
      </div>

      <Page className="flex flex-col gap-12 lg:gap-14">
        <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <Chapters entry={entry} source={source} pick={pick} onPick={choose} open={(number) => void open(number)} opening={opening} />

          {/* The chapter list's partner: the same panel, a row per fact. It stays in view beside a long list. */}
          <aside aria-labelledby="about-heading" className="min-w-0 self-start overflow-hidden rounded-panel border border-line-soft bg-layer lg:sticky lg:top-24">
            <div className="p-4 sm:p-5">
              {/* As tall as the chapter list's head beside it, so the two names sit on one line. */}
              <h2 id="about-heading" className="display flex min-h-11 items-center text-xl">
                About
              </h2>
            </div>
            <dl className="grid grid-cols-2">
              {about.map(({ term, value, half }) => (
                <div key={term} className={cn('min-w-0 border-t border-line-soft px-4 py-3.5 sm:px-5', !half && 'col-span-2')}>
                  <dt className="text-sm text-ink-3">{term}</dt>
                  <dd className="mt-1 text-base leading-relaxed [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
            {!partial && (
              <div className="border-t border-line-soft p-4 sm:p-5">
                <a href={title.sourceUrl} target="_blank" rel="noreferrer" className={cn(textLink, 'inline-flex items-center gap-1.5 text-base')}>
                  This title on {title.sourceName}
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
            )}
          </aside>
        </div>

        {title.similar.length > 0 && (
          <section aria-labelledby="similar-heading">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 id="similar-heading" className="display text-xl sm:text-2xl">
                More like this
              </h2>
              <ShelfArrows shelf={similar} />
            </div>
            <PosterShelf shelf={similar} label="More like this">
              {title.similar.map((other) => (
                <li key={other.id}>
                  <Poster title={other} inLibrary={library.has(other.id)} onAdd={add} />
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

/** Longer than this and the summary opens folded to a few lines, so the billboard stays a billboard. */
const LONG_SUMMARY = 280;

function Summary({ text }: { text: string }) {
  const long = text.length > LONG_SUMMARY;
  const [open, setOpen] = useState(false);
  const paragraphs = text.split('\n\n');
  // Folded, the text runs as one block so the cut lands at a line, not between paragraphs.
  return (
    <div>
      <div id="summary-text" className={cn('space-y-4 text-md leading-relaxed text-ink-2', long && !open && 'line-clamp-5 sm:line-clamp-3')}>
        {long && !open ? <p>{paragraphs.join(' ')}</p> : paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls="summary-text"
          onClick={() => setOpen((value) => !value)}
          className={cn(textLink, 'mt-2 rounded-md py-1 text-base')}
        >
          {open ? 'Show less' : 'Read the full summary'}
        </button>
      )}
    </div>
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
function useOpenChapter(title: CatalogTitleDetail, entry: TitleDetail | undefined) {
  const { signedIn } = useAccount();
  const navigate = useNavigate();
  const adder = useAddFromCatalog();
  const [opening, setOpening] = useState<number | null>(null);

  const open = async (number: number) => {
    if (!signedIn) {
      void navigate(`/title/${title.id}/read/${number}`);
      return;
    }
    const chapterOf = (detail: TitleDetail) => detail.chapters.find((candidate) => candidate.number === number);
    setOpening(number);
    try {
      let chapter = entry && chapterOf(entry);
      if (!chapter) {
        const { title: added } = await adder.mutateAsync(title);
        // A title can be added before its chapters are looked up. Asking for it once more waits for them.
        chapter = chapterOf(added) ?? chapterOf((await api.title(added.id)).title);
      }
      if (chapter) void navigate(`/read/${chapter.id}`);
      else toast.error('That chapter could not be opened. Try again in a moment.');
    } catch (error) {
      toast.error(errorMessage(error));
    }
    setOpening(null);
  };

  return { open, opening };
}

/** Shown at first. A long series would otherwise push everything under the list off the page. */
const CHAPTERS_SHOWN = 30;

interface ChaptersProps {
  /** The title in the reader's library, when it is there. */
  entry: TitleDetail | undefined;
  source: ReturnType<typeof useCatalogChapters>;
  /** The chapter source that was chosen for the title, by its key. */
  pick: string | undefined;
  onPick: (key: string) => void;
  open: (number: number) => void;
  opening: number | null;
}

/**
 * The title's chapters in a panel of their own: how many there are, the order, a search once the
 * list is long, then a row each. The foot says which source they are read from, and changes it. The reader's own rows carry their progress; until the title is in
 * their library, the source's list stands in and opening a chapter adds the title.
 */
function Chapters({ entry, source, pick, onPick, open, opening }: ChaptersProps) {
  const options = source.data?.sources ?? [];
  const current = options.find((option) => option.key === source.data?.sourceKey);
  // The choice shows in the control at once; the list follows when it has loaded. A choice with no chapters of the title is not shown.
  const reading = options.some((option) => option.key === pick && option.chapterCount) ? pick : current?.key;
  const [all, setAll] = useState(false);
  const [newestFirst, setNewestFirst] = useState(true);
  const [wanted, setWanted] = useState('');
  const mine = entry?.chapters ?? [];
  const listed: (ChapterSummary | SourceChapter)[] = mine.length > 0 ? mine : (source.data?.chapters ?? []);
  // The reader's own rows do not carry what only the source knows (the date, the group), so that is looked up by chapter number.
  const atSource = new Map(source.data?.chapters.map((chapter) => [chapter.number, chapter]));
  const found = findChapters(listed, wanted);
  const rows = newestFirst ? found.toReversed() : found;
  // A search looks through every chapter, so its answers are never cut short.
  const shown = all || wanted.trim() ? rows : rows.slice(0, CHAPTERS_SHOWN);
  const SortIcon = newestFirst ? ArrowDownWideNarrow : ArrowUpNarrowWide;
  const rowClass = 'pressable grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3.5 text-left hover:bg-raised sm:px-5';
  const inset = 'border-t border-line-soft p-4 sm:p-5';

  const nothing = () => {
    if (source.isPending) {
      return (
        <div aria-busy="true" aria-label="Loading chapters" className={cn(inset, 'flex flex-col gap-2')}>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-11 rounded-control" />
          ))}
        </div>
      );
    }
    if (source.isError) {
      return (
        <div className={inset}>
          <ErrorState error={source.error} onRetry={() => void source.refetch()} />
        </div>
      );
    }
    return (
      <div className={cn(inset, 'space-y-2 text-md leading-relaxed text-ink-2')}>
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
  };

  return (
    <section aria-labelledby="chapters-heading" className="min-w-0 self-start overflow-hidden rounded-panel border border-line-soft bg-layer">
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h2 id="chapters-heading" className="display text-xl">
            {listed.length > 0 ? plural(listed.length, 'Chapter') : 'Chapters'}
          </h2>
          {listed.length > 1 && (
            <Button aria-label={newestFirst ? 'Newest first. Switch to oldest first.' : 'Oldest first. Switch to newest first.'} onClick={() => setNewestFirst((value) => !value)}>
              <SortIcon aria-hidden="true" className="size-4" />
              {newestFirst ? 'Newest' : 'Oldest'}
            </Button>
          )}
        </div>
        {listed.length > CHAPTERS_SHOWN && <ChapterSearch value={wanted} onChange={setWanted} />}
      </div>

      {listed.length === 0 ? (
        nothing()
      ) : shown.length === 0 ? (
        <p role="status" className={cn(inset, 'text-base text-ink-2')}>
          No chapter matches “{wanted.trim()}”. Try its number.
        </p>
      ) : (
        // The list dims while a changed source loads: the rows on screen are still the last one's.
        <ul aria-busy={source.isPlaceholderData || undefined} className={cn('border-t border-line-soft transition-opacity duration-150 ease-out', source.isPlaceholderData && 'opacity-50')}>
          {shown.map((chapter) => {
            const own = 'id' in chapter ? chapter : null;
            const current = own !== null && entry?.position?.chapterId === own.id;
            const done = !own ? 0 : own.read ? own.pageCount : current && entry?.position ? entry.position.pageIndex + 1 : Math.round((own.percent / 100) * own.pageCount);
            const listing = atSource.get(chapter.number);
            // The reader's own progress comes first. Otherwise the row says when the chapter came out.
            const state = own?.read ? 'Read' : done > 0 ? `Page ${done} of ${chapter.pageCount}` : listing?.publishedAt ? lastRead(listing.publishedAt) : chapter.pageCount > 0 ? plural(chapter.pageCount, 'page') : '';
            const note = [chapter.name, listing?.group].filter(Boolean).join(' · ');
            const body = (
              <>
                <span className="min-w-0">
                  <span className="block truncate text-md font-semibold">Chapter {chapterNumber(chapter.number)}</span>
                  {note && <span className="block truncate text-sm text-ink-3">{note}</span>}
                </span>
                <span className={cn('tabular flex items-center gap-1 text-sm', own?.read ? 'text-ink-2' : 'text-ink-3')}>
                  {own?.read && <Check aria-hidden="true" className="size-4 text-accent" />}
                  {state}
                </span>
                {own && done > 0 && !own.read && <PageStrip className="col-span-2 mt-2 h-1" max={24} total={own.pageCount} done={done} label={state} />}
              </>
            );
            return (
              <li key={chapter.number} className="border-b border-line-soft last:border-b-0">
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
      )}

      {(rows.length > shown.length || current) && (
        <div className={cn(inset, 'flex flex-col items-start gap-3')}>
          {rows.length > shown.length && <Button onClick={() => setAll(true)}>Show all {rows.length} chapters</Button>}
          {source.data?.source && current && (
            <>
              <label className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-3">
                Chapters are read from
                <span className="min-w-0 flex-1 basis-60 sm:max-w-80">
                  <SelectControl value={reading} onChange={(event) => onPick(event.target.value)}>
                    {/* Every source that was asked is named, the one with the most chapters first, so it is plain why one cannot be chosen. */}
                    {options.map((option) => (
                      <option key={option.key} value={option.key} disabled={!option.chapterCount}>
                        {option.name} · {option.chapterCount === null ? 'not answering' : option.chapterCount === 0 ? 'no chapters' : plural(option.chapterCount, 'chapter')}
                      </option>
                    ))}
                  </SelectControl>
                </span>
              </label>
              <p className="text-sm leading-relaxed text-ink-3">
                {source.data.source.name !== current.name && `This list draws on ${source.data.source.name}. `}
                {source.data.chapters.some((chapter) => chapter.group) && 'Each one names the group that translated it. '}
                {source.data.externalCount > 0 && `${plural(source.data.externalCount, 'more chapter')} can only be read on the publisher's own site. `}
                <a href={source.data.source.url} target="_blank" rel="noreferrer" className="font-semibold text-ink-2 underline decoration-ink-off underline-offset-4 transition-colors duration-150 hover:text-ink">
                  This title on {current.name}
                </a>
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function TitleSkeleton() {
  // Stands where the cover and the name will, so they arrive in place.
  return (
    <div aria-busy="true" aria-label="Loading the title" className="grid gap-x-7 pt-14 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-start sm:pt-22 md:pt-[4.25rem] lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-10 lg:pt-14">
      <Skeleton className="mx-auto aspect-[2/3] w-[54%] max-w-[15rem] rounded-cover sm:w-full sm:max-w-none" />
      <div className="mt-6 flex max-w-[46rem] flex-col gap-3 sm:mt-0">
        <Skeleton className="h-10 w-4/5 max-w-md rounded-md sm:h-12" />
        <Skeleton className="h-4 w-1/2 max-w-xs rounded-md" />
        <Skeleton className="mt-4 h-12 rounded-full sm:w-56" />
        <Skeleton className="mt-4 h-20 rounded-md" />
      </div>
    </div>
  );
}
