import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Check, Ellipsis, Heart, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import type { ChapterSummary, Shelf, TitleDetail, TitleSummary } from '@shared/contract.ts';
import { ApiError, errorMessage } from '@/lib/api.ts';
import { cn } from '@/lib/cn.ts';
import { findChapters } from '@/lib/library.ts';
import { chapterLabel, chapterNumber, FORMAT_LABEL, lastRead, MATURITY_LABEL, pageOf, plural, PUBLICATION_LABEL, SHELF_LABEL, SHELVES } from '@/lib/format.ts';
import { useDeleteChapter, useDeleteTitle, usePatchTitle, useTitle, useTitles } from '@/lib/queries.ts';
import { Button, buttonClass, IconButton } from '@/components/Button.tsx';
import { ChapterSearch } from '@/components/Catalog.tsx';
import { Cover } from '@/components/Cover.tsx';
import { SelectField, TextArea } from '@/components/Field.tsx';
import { ActionMenu, ConfirmDialog } from '@/components/Overlays.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { ErrorState, Skeleton } from '@/components/States.tsx';

interface InspectorProps {
  id: string;
  onClose: () => void;
  /** The docked panel needs its own close button; the overlay brings one. */
  showClose: boolean;
}

/** One title's record: read it, shelve it, rate it, manage its chapters. */
export function TitleInspector({ id, onClose, showClose }: InspectorProps) {
  const query = useTitle(id);
  // What the library's list has of the title is shown at once. Its chapters and notes follow.
  const listed = useTitles().data?.titles.find((title) => title.id === id);

  if (query.isError && !query.data) {
    const gone = query.error instanceof ApiError && query.error.status === 404;
    return (
      <div className="p-5">
        {gone ? (
          <div role="alert">
            <h2 className="text-lg font-title">This title is gone</h2>
            <p className="mt-2 text-md text-ink-2">It was removed from your library, so there is nothing to show.</p>
            <Button className="mt-5" onClick={onClose}>
              Close
            </Button>
          </div>
        ) : (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} className="py-4" />
        )}
      </div>
    );
  }
  const title = query.data?.title ?? listed;
  if (!title) return <InspectorSkeleton />;
  return <Record title={title} detail={query.data?.title} onClose={onClose} showClose={showClose} />;
}

/** `detail` is the title in full, once it is there. */
function Record({ title, detail, onClose, showClose }: { title: TitleSummary; detail: TitleDetail | undefined; onClose: () => void; showClose: boolean }) {
  const patch = usePatchTitle(title.id);
  const remove = useDeleteTitle();
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const save = (changes: Parameters<typeof patch.mutate>[0]) =>
    patch.mutate(changes, { onError: (error) => toast.error(errorMessage(error)) });

  const removeTitle = () => {
    remove.mutate(title.id, {
      onSuccess: () => {
        setConfirmingRemove(false);
        onClose();
        toast.success(`"${title.name}" was removed from your library.`);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  const position = title.position;
  const facts = [MATURITY_LABEL[title.maturity], FORMAT_LABEL[title.format], PUBLICATION_LABEL[title.publicationStatus], detail?.releaseYear ? String(detail.releaseYear) : null]
    .filter((fact) => fact && fact !== 'Unknown')
    .join(' · ');

  return (
    <div className="flex flex-col gap-7 p-5 pb-8">
      <header className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4">
        <Cover src={title.coverUrl} name={title.name} isSample={title.isSample} eager />
        <div className={cn('min-w-0 self-end', showClose ? 'pr-10' : 'pr-9')}>
          <h2 className="line-clamp-4 text-lg leading-snug font-title">{title.name}</h2>
          {title.author && <p className="mt-1 truncate text-base text-ink-2">{title.author}</p>}
          <p className="mt-1 text-sm text-ink-3">{facts}</p>
        </div>
        {showClose && (
          <IconButton label="Close details" onClick={onClose} className="absolute top-3 right-3">
            <X className="size-5" />
          </IconButton>
        )}
      </header>

      <div className="flex flex-col gap-3">
        {!title.nextChapterId && <p className="text-base text-ink-2">There is nothing to read for this title yet.</p>}
        {/* Side by side, and one under the other where they do not fit. */}
        <div className="flex flex-wrap gap-3 empty:hidden">
          {title.nextChapterId && (
            <Link to={`/read/${title.nextChapterId}`} className={buttonClass({ variant: 'primary', size: 'lg', className: 'grow-3' })}>
              {position ? 'Continue reading' : 'Start reading'}
            </Link>
          )}
          {title.catalogId !== null && (
            <Link to={`/title/${title.catalogId}`} className={buttonClass({ size: 'lg', className: 'grow' })}>
              Details
            </Link>
          )}
        </div>
        {position && (
          <p className="tabular text-sm text-ink-2">
            {[chapterLabel(position.chapterNumber, position.chapterName), pageOf(position)?.toLowerCase()].filter(Boolean).join(', ')}. Last read {lastRead(position.updatedAt)}.
          </p>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <SelectField label="Shelf" value={title.shelf} onChange={(event) => save({ shelf: event.target.value as Shelf })}>
          {SHELVES.map((shelf) => (
            <option key={shelf} value={shelf}>
              {SHELF_LABEL[shelf]}
            </option>
          ))}
        </SelectField>
        <IconButton
          label={title.favorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={title.favorite}
          active={title.favorite}
          onClick={() => save({ favorite: !title.favorite })}
          className="border border-line"
        >
          <Heart className={cn('size-5', title.favorite && 'fill-current')} />
        </IconButton>
      </div>

      <Rating value={title.rating} onChange={(rating) => save({ rating })} />

      {detail ? (
        <>
          <Chapters title={detail} />
          <Notes titleId={detail.id} saved={detail.notes ?? ''} />
          <About title={detail} />
        </>
      ) : (
        <ChaptersSkeleton />
      )}

      <div className="flex flex-wrap gap-3 border-t border-line-soft pt-6">
        <Link to={`/library/${title.id}/edit`} className={buttonClass()}>
          <Pencil aria-hidden="true" className="size-4" />
          Edit details
        </Link>
        <Button variant="danger" onClick={() => setConfirmingRemove(true)}>
          <Trash2 aria-hidden="true" className="size-4" />
          Remove title
        </Button>
      </div>

      <ConfirmDialog
        open={confirmingRemove}
        onOpenChange={setConfirmingRemove}
        title={`Remove "${title.name}"?`}
        confirmLabel="Remove title"
        danger
        loading={remove.isPending}
        onConfirm={removeTitle}
      >
        <p>
          This takes the title off your library, with your reading place, rating and notes{title.catalogId === null && ', and deletes its pages'}. It cannot be
          undone.
        </p>
      </ConfirmDialog>
    </div>
  );
}

function Rating({ value, onChange }: { value: number | null; onChange: (value: number | null) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span id="rating-label" className="text-sm font-semibold">
          Your rating
        </span>
        <span className="tabular text-sm text-ink-3">{value === null ? 'Not rated' : `${value} out of 10`}</span>
      </div>
      <div role="group" aria-labelledby="rating-label" className="grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, index) => {
          const score = index + 1;
          const filled = value !== null && score <= value;
          return (
            <button
              key={score}
              type="button"
              aria-pressed={value === score}
              aria-label={`${score} out of 10`}
              // Pressing the current score again clears the rating.
              onClick={() => onChange(value === score ? null : score)}
              className={cn(
                'pressable tabular h-9 rounded-lg text-sm font-semibold',
                // The chosen score is outlined, not filled: the one solid amber in this panel is the read button.
                value === score
                  ? 'bg-accent-wash text-accent ring-1 ring-accent ring-inset'
                  : filled
                    ? 'bg-accent-wash text-accent'
                    : 'bg-raised text-ink-2 hover:bg-raised-hover hover:text-ink',
              )}
            >
              {score}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The panel holds more than chapters, so a long list starts short and grows when asked. */
const CHAPTERS_SHOWN = 10;
const CHAPTERS_MORE = 50;

function Chapters({ title }: { title: TitleDetail }) {
  const remove = useDeleteChapter();
  const [pending, setPending] = useState<ChapterSummary | null>(null);
  const [wanted, setWanted] = useState('');
  // A long list starts at the chapter the button above opens, or with the last few when that one is near the end.
  const [start, setStart] = useState(() =>
    Math.max(0, Math.min(title.chapters.findIndex(({ id }) => id === title.nextChapterId), title.chapters.length - CHAPTERS_SHOWN)),
  );
  const [count, setCount] = useState(CHAPTERS_SHOWN);
  const found = findChapters(title.chapters, wanted);
  const from = wanted.trim() ? 0 : start;
  const earlier = Math.min(from, CHAPTERS_MORE);

  const removeChapter = () => {
    if (!pending) return;
    remove.mutate(pending.id, {
      onSuccess: () => {
        toast.success(`Chapter ${chapterNumber(pending.number)} was removed.`);
        setPending(null);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  return (
    <section aria-labelledby="chapters-heading" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 id="chapters-heading" className="text-sm font-semibold">
          Chapters <span className="tabular font-medium text-ink-3">{title.chapters.length}</span>
        </h3>
      </div>

      {title.chapters.length > CHAPTERS_SHOWN && <ChapterSearch value={wanted} onChange={setWanted} />}
      {earlier > 0 && (
        <Button
          variant="ghost"
          onClick={() => {
            setStart(from - earlier);
            setCount(count + earlier);
          }}
        >
          Show earlier chapters
        </Button>
      )}

      {title.chapters.length === 0 ? (
        <p className="text-base text-ink-2">No chapters yet. They appear here when a chapter source has them.</p>
      ) : found.length === 0 ? (
        <p role="status" className="py-2 text-base text-ink-2">
          No chapter matches “{wanted.trim()}”. Try its number.
        </p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {found.slice(from, from + count).map((chapter) => {
            // The chapter the reader is in has an exact page; older ones only keep how far they got.
            const here = title.position?.chapterId === chapter.id ? title.position : null;
            const pagesDone = here ? here.pageIndex + 1 : Math.max(1, Math.round((chapter.percent / 100) * chapter.pageCount));
            return (
              <li key={chapter.id} className="flex items-center gap-1 rounded-control hover:bg-raised/60">
                <Link to={`/read/${chapter.id}`} className="grid min-h-11 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-2 py-2.5">
                  <span className="truncate text-base font-semibold">{chapterLabel(chapter.number, chapter.name)}</span>
                  {chapter.read ? (
                    <span className="flex items-center gap-1 text-sm text-ink-2">
                      <Check aria-hidden="true" className="size-4 text-accent" />
                      Read
                    </span>
                  ) : (
                    // Some sources do not say how long a chapter is until it is opened.
                    chapter.pageCount > 0 && <span className="tabular text-sm text-ink-3">{plural(chapter.pageCount, 'page')}</span>
                  )}
                  {!chapter.read && (here !== null || chapter.percent > 0) && (
                    <PageStrip
                      className="col-span-2 mt-1.5 h-1"
                      max={24}
                      total={chapter.pageCount}
                      done={pagesDone}
                      label={`Page ${pagesDone} of ${chapter.pageCount}`}
                    />
                  )}
                </Link>
                {/* A chapter from the source would only come back, so there is nothing to remove. */}
                {!chapter.fromSource && <ActionMenu
                  actions={[{ label: 'Remove chapter', icon: <Trash2 className="size-4" />, danger: true, onSelect: () => setPending(chapter) }]}
                  trigger={
                    <IconButton label={`More actions for chapter ${chapterNumber(chapter.number)}`} className="size-9 md:size-9">
                      <Ellipsis className="size-4" />
                    </IconButton>
                  }
                />}
              </li>
            );
          })}
        </ul>
      )}
      {found.length > from + count && <Button onClick={() => setCount(count + CHAPTERS_MORE)}>Show more chapters</Button>}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending ? `Remove chapter ${chapterNumber(pending.number)}?` : 'Remove chapter?'}
        confirmLabel="Remove chapter"
        danger
        loading={remove.isPending}
        onConfirm={removeChapter}
      >
        <p>This deletes the chapter's pages and your reading position in it. It cannot be undone.</p>
      </ConfirmDialog>
    </section>
  );
}

/** Personal notes save on their own shortly after typing stops; a failed save keeps the draft. */
function Notes({ titleId, saved }: { titleId: string; saved: string }) {
  const patch = usePatchTitle(titleId);
  const [draft, setDraft] = useState(saved);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const dirty = draft !== saved;

  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      setState('saving');
      patch.mutate(
        { notes: draft.trim() === '' ? null : draft },
        { onSuccess: () => setState('saved'), onError: () => setState('failed') },
      );
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const status =
    state === 'saving' ? 'Saving…' : state === 'failed' ? 'Not saved. Keep typing to try again.' : state === 'saved' && !dirty ? 'Saved' : undefined;

  return (
    <TextArea
      label="Notes"
      hint={status ?? 'Only you can see these.'}
      error={state === 'failed' ? status : undefined}
      placeholder="Where you stopped, what you thought, who to recommend it to"
      rows={3}
      maxLength={5000}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
    />
  );
}

function About({ title }: { title: TitleDetail }) {
  const rows = [
    { label: 'Artist', value: title.artist },
    // A mature title's mark is kept among its genres. It is already said under the name.
    { label: 'Genres', value: title.genres.filter((genre) => genre !== MATURITY_LABEL[title.maturity]).join(', ') },
    { label: 'Tags', value: title.tags.join(', ') },
    { label: 'Added', value: lastRead(title.createdAt) },
  ].filter((row) => row.value);

  return (
    <section aria-labelledby="about-heading" className="flex flex-col gap-3">
      <h3 id="about-heading" className="text-sm font-semibold">
        About
      </h3>
      {title.description ? (
        <p className="text-base leading-relaxed text-ink-2">{title.description}</p>
      ) : (
        <p className="text-base text-ink-3">No description. Use "Edit details" to add one.</p>
      )}
      <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-ink-3">{row.label}</dt>
            <dd className="text-ink-2">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function InspectorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading title details" className="flex flex-col gap-7 p-5">
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4">
        <Skeleton className="aspect-[2/3]" />
        <div className="flex flex-col justify-end gap-2">
          <Skeleton className="h-6 w-4/5 rounded-md" />
          <Skeleton className="h-4 w-1/2 rounded-md" />
        </div>
      </div>
      <Skeleton className="h-12" />
      <Skeleton className="h-10" />
      <Skeleton className="h-9" />
      <ChaptersSkeleton />
    </div>
  );
}

const ChaptersSkeleton = () => (
  <div aria-busy="true" aria-label="Loading chapters" className="flex flex-col gap-2">
    {Array.from({ length: 4 }, (_, index) => (
      <Skeleton key={index} className="h-10" />
    ))}
  </div>
);
