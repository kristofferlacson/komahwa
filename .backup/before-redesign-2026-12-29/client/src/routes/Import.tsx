import { useEffect, useRef, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowDownUp, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BRIEF_GENRES } from '@shared/contract.ts';
import type { ConfigResponse, Format, ImportCommit, ImportPage, ImportResponse, ImportState, Shelf } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { api, ApiError, errorMessage } from '@/lib/api.ts';
import { cn } from '@/lib/cn.ts';
import { chapterNumber, fileSize, plural, SHELF_LABEL, SHELVES } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { keys, useConfig, useInvalidateLibrary, useTitle, useTitles } from '@/lib/queries.ts';
import { Button, buttonClass } from '@/components/Button.tsx';
import { ChipGroup, Segmented, SelectField, TextField } from '@/components/Field.tsx';
import { PageStrip } from '@/components/PageStrip.tsx';
import { ErrorState, InlineError, Skeleton } from '@/components/States.tsx';

const ARCHIVES = ['.cbz', '.zip', '.cbr', '.pdf'];
const extensionOf = (name: string) => name.slice(name.lastIndexOf('.')).toLowerCase();
const acceptedList = (config: ConfigResponse) => config.acceptedExtensions.map((extension) => extension.slice(1).toUpperCase()).join(', ');

/** Catches the obvious problems before any bytes are sent. The server checks again. */
function checkFiles(files: File[], config: ConfigResponse): string | null {
  const { limits, acceptedExtensions } = config;
  const unknown = files.find((file) => !acceptedExtensions.includes(extensionOf(file.name)));
  if (unknown) return `"${unknown.name}" is not a file PANEL can import. Accepted files: ${acceptedList(config)}.`;

  const archives = files.filter((file) => ARCHIVES.includes(extensionOf(file.name)));
  const images = files.filter((file) => !ARCHIVES.includes(extensionOf(file.name)));
  if (archives.length > 1) return 'Import one archive or PDF at a time. Each file becomes one chapter.';
  if (archives.length === 1 && images.length > 0) return 'Choose either one archive or a set of images, not both together.';

  const bigArchive = archives.find((file) => file.size > limits.maxArchiveBytes);
  if (bigArchive) {
    return `"${bigArchive.name}" is ${fileSize(bigArchive.size)}. The limit is ${fileSize(limits.maxArchiveBytes)}. Split it into smaller chapters and try again.`;
  }
  const bigImage = images.find((file) => file.size > limits.maxImageBytes);
  if (bigImage) return `"${bigImage.name}" is ${fileSize(bigImage.size)}. Single images can be up to ${fileSize(limits.maxImageBytes)}.`;
  if (images.length > limits.maxFilesPerUpload) {
    return `That is ${images.length} images. One upload takes up to ${limits.maxFilesPerUpload}. Zip them into a CBZ, or import fewer at a time.`;
  }
  return null;
}

interface Upload {
  files: File[];
  fraction: number;
  abort: () => void;
}

export function Import() {
  useDocumentTitle('Import');
  const [params, setParams] = useSearchParams();
  const importId = params.get('id');
  const targetTitleId = params.get('title');
  const config = useConfig();
  const client = useQueryClient();
  const [upload, setUpload] = useState<Upload | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const setImportId = (id: string | null) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (id) next.set('id', id);
        else next.delete('id');
        return next;
      },
      { replace: true },
    );
  };

  const state = useQuery({
    queryKey: ['import', importId],
    queryFn: () => api.importState(importId as string),
    enabled: importId !== null,
    staleTime: 0,
    gcTime: 0,
    // Poll while the server is still reading pages; stop the moment it settles.
    refetchInterval: (query) => (query.state.data?.import.status === 'PROCESSING' ? 700 : false),
  });

  const start = (files: File[]) => {
    if (!config.data || files.length === 0) return;
    const invalid = checkFiles(files, config.data);
    if (invalid) {
      setProblem(invalid);
      return;
    }
    setProblem(null);
    const handle = api.uploadImport(files, (fraction) => setUpload((current) => (current ? { ...current, fraction } : current)));
    setUpload({ files, fraction: 0, abort: handle.abort });
    handle.promise
      .then((response) => {
        client.setQueryData(['import', response.import.id], response);
        setImportId(response.import.id);
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setProblem(errorMessage(error));
      })
      .finally(() => setUpload(null));
  };

  const discard = useMutation({
    mutationFn: (id: string) => api.cancelImport(id),
    onSettled: () => setImportId(null),
  });

  const reset = () => {
    setProblem(null);
    if (importId) discard.mutate(importId);
  };

  return (
    <Page className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight">Import</h1>
        <p className="mt-2 max-w-[62ch] text-md leading-relaxed text-ink-2">
          Add a chapter from a file you own. PANEL reads the pages, puts them in order, and keeps them private to your account.
        </p>
      </header>

      {config.isPending ? (
        <Skeleton className="h-64 rounded-sheet" />
      ) : config.isError ? (
        <ErrorState error={config.error} onRetry={() => void config.refetch()} />
      ) : upload ? (
        <Uploading upload={upload} />
      ) : importId === null ? (
        <Picker config={config.data} problem={problem} onFiles={start} targetTitleId={targetTitleId} />
      ) : state.isPending ? (
        <Skeleton className="h-64 rounded-sheet" />
      ) : state.isError ? (
        <Stopped
          message={
            state.error instanceof ApiError && state.error.status === 404
              ? 'This import is no longer available. It was saved, discarded, or it expired.'
              : errorMessage(state.error)
          }
          onAgain={() => setImportId(null)}
        />
      ) : state.data.import.status === 'PROCESSING' ? (
        <Processing state={state.data.import} onCancel={reset} cancelling={discard.isPending} />
      ) : state.data.import.status === 'FAILED' ? (
        <Stopped message={state.data.import.error?.message ?? 'PANEL could not read that file.'} onAgain={reset} />
      ) : state.data.import.status === 'COMMITTED' ? (
        <Stopped message="This import is already saved in your library." onAgain={() => setImportId(null)} tone="neutral" />
      ) : (
        <Review key={state.data.import.id} state={state.data.import} targetTitleId={targetTitleId} onDiscard={reset} discarding={discard.isPending} />
      )}
    </Page>
  );
}

interface PickerProps {
  config: ConfigResponse;
  problem: string | null;
  onFiles: (files: File[]) => void;
  targetTitleId: string | null;
}

function Picker({ config, problem, onFiles, targetTitleId }: PickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const target = useTitle(targetTitleId);
  const { limits, features } = config;

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    onFiles(Array.from(event.dataTransfer.files));
  };

  const archiveNames = ['CBZ', 'ZIP', features.cbr ? 'CBR' : null, features.pdf ? 'PDF' : null].filter(Boolean).join(', ');

  return (
    <div className="flex flex-col gap-6">
      {target.data && (
        <p className="text-md text-ink-2">
          Adding a chapter to <strong className="font-bold text-ink">{target.data.title.name}</strong>.
        </p>
      )}
      {problem && <InlineError>{problem}</InlineError>}

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center gap-4 rounded-sheet border-2 border-dashed px-6 py-12 text-center transition-colors duration-150 sm:py-16',
          over ? 'border-accent bg-accent-wash' : 'border-line bg-layer',
        )}
      >
        <FileUp aria-hidden="true" className={cn('size-8', over ? 'text-accent' : 'text-ink-2')} />
        <div>
          <p className="text-lg font-extrabold tracking-tight">{over ? 'Drop to start the import' : 'Drop a chapter file here'}</p>
          <p className="mt-1 text-base text-ink-2">One archive or PDF, or a set of page images.</p>
        </div>
        <Button variant="primary" size="lg" onClick={() => input.current?.click()}>
          Choose files
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={config.acceptedExtensions.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            onFiles(Array.from(event.target.files ?? []));
            // Clearing the value lets the same file be chosen again after an error.
            event.target.value = '';
          }}
        />
      </div>

      <dl className="grid max-w-3xl gap-x-10 gap-y-4 text-base sm:grid-cols-2">
        <div>
          <dt className="font-bold">Archives</dt>
          <dd className="mt-0.5 text-ink-2">
            {archiveNames}. One file per chapter, up to {fileSize(limits.maxArchiveBytes)}.
          </dd>
        </div>
        <div>
          <dt className="font-bold">Loose pages</dt>
          <dd className="mt-0.5 text-ink-2">
            JPG, PNG, or WebP. Up to {limits.maxFilesPerUpload} files at once, {fileSize(limits.maxImageBytes)} each.
          </dd>
        </div>
        <div>
          <dt className="font-bold">Page order</dt>
          <dd className="mt-0.5 text-ink-2">Pages are sorted by file name, so page2 comes before page10. You can fix the order before saving.</dd>
        </div>
        <div>
          <dt className="font-bold">Your files, your library</dt>
          <dd className="mt-0.5 text-ink-2">Import only files you own or have the right to read. Nothing you import is shared with other accounts.</dd>
        </div>
      </dl>
    </div>
  );
}

function Meter({ fraction, label }: { fraction: number; label: string }) {
  const clamped = Math.max(0, Math.min(1, fraction));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      className="h-1.5 overflow-hidden rounded-full bg-line"
    >
      <div className="h-full origin-left bg-accent transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${clamped})` }} />
    </div>
  );
}

function Uploading({ upload }: { upload: Upload }) {
  const total = upload.files.reduce((sum, file) => sum + file.size, 0);
  const names = upload.files.length === 1 ? upload.files[0]?.name : `${upload.files.length} images`;
  const sent = upload.fraction >= 1;
  return (
    <section aria-live="polite" className="max-w-2xl rounded-sheet border border-line bg-layer p-6">
      <h2 className="text-lg font-extrabold tracking-tight">{sent ? 'Upload finished. Starting to read pages.' : 'Uploading'}</h2>
      <p className="mt-1 truncate text-base text-ink-2">
        {names} · {fileSize(total)}
      </p>
      <div className="mt-4">
        <Meter fraction={upload.fraction} label="Upload progress" />
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <span className="tabular text-base text-ink-2">{Math.round(upload.fraction * 100)}% sent</span>
        <Button variant="ghost" onClick={upload.abort} disabled={sent}>
          Cancel upload
        </Button>
      </div>
    </section>
  );
}

function Processing({ state, onCancel, cancelling }: { state: ImportState; onCancel: () => void; cancelling: boolean }) {
  const known = state.totalPages !== null && state.totalPages > 0;
  return (
    <div className="flex flex-col gap-6">
      <section aria-live="polite" className="max-w-2xl rounded-sheet border border-line bg-layer p-6">
        <h2 className="text-lg font-extrabold tracking-tight">Reading pages</h2>
        <p className="tabular mt-1 text-base text-ink-2">
          {known ? `${state.processedPages} of ${plural(state.totalPages ?? 0, 'page')} ready` : 'Opening the file'}
          {' · '}
          {state.fileNames.length === 1 ? state.fileNames[0] : `${state.fileNames.length} images`}
        </p>
        <div className="mt-4">
          {/* Once the page count is known, progress is drawn the way the rest of the app draws it: one tick per page. */}
          {known ? (
            <PageStrip
              max={48}
              total={state.totalPages ?? 0}
              done={state.processedPages}
              label={`${state.processedPages} of ${plural(state.totalPages ?? 0, 'page')} ready`}
            />
          ) : (
            <Meter fraction={0} label="Opening the file" />
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="ghost" onClick={onCancel} loading={cancelling}>
            Cancel import
          </Button>
        </div>
      </section>
      {state.pages.length > 0 && (
        <ul aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-3">
          {state.pages.map((page) => (
            <li key={page.id} className="arrive aspect-[2/3] overflow-hidden rounded-control bg-card">
              <img src={page.thumbUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover object-top" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stopped({ message, onAgain, tone = 'error' }: { message: string; onAgain: () => void; tone?: 'error' | 'neutral' }) {
  return (
    <div className="flex max-w-2xl flex-col items-start gap-5">
      {tone === 'error' ? <InlineError className="w-full">{message}</InlineError> : <p className="text-md text-ink-2">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={onAgain}>
          Import another file
        </Button>
        <Link to="/library" className={buttonClass()}>
          Open Library
        </Link>
      </div>
    </div>
  );
}

interface ReviewProps {
  state: ImportState;
  targetTitleId: string | null;
  onDiscard: () => void;
  discarding: boolean;
}

/** The pages on one side, the few facts PANEL needs on the other. Nothing is saved until the button says so. */
function Review({ state, targetTitleId, onDiscard, discarding }: ReviewProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const invalidate = useInvalidateLibrary();
  const library = useTitles({ sort: 'name' });
  const existingTitles = library.data?.titles ?? [];

  const [destination, setDestination] = useState<'new' | 'existing'>(targetTitleId ? 'existing' : 'new');
  const [titleId, setTitleId] = useState(targetTitleId ?? '');
  const [name, setName] = useState(state.suggested.name);
  const [format, setFormat] = useState<Format>(state.suggested.format);
  const [shelf, setShelf] = useState<Shelf>('READING');
  const [author, setAuthor] = useState('');
  const [genres, setGenres] = useState<string[]>([]);
  const [chapter, setChapter] = useState(state.suggested.chapterNumber === null ? '' : chapterNumber(state.suggested.chapterNumber));
  const [chapterTouched, setChapterTouched] = useState(state.suggested.chapterNumber !== null);
  const [chapterName, setChapterName] = useState('');
  const [coverPageId, setCoverPageId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const chosen = useTitle(destination === 'existing' && titleId ? titleId : null);

  // With no number in the file name, offer the next free one for the chosen title.
  useEffect(() => {
    if (chapterTouched) return;
    if (destination === 'new') {
      setChapter('1');
      return;
    }
    if (chosen.data) {
      const last = chosen.data.title.chapters.reduce((highest, item) => Math.max(highest, item.number), 0);
      setChapter(chapterNumber(Math.floor(last) + 1));
    }
  }, [chapterTouched, destination, chosen.data]);

  const applyState = (response: ImportResponse) => client.setQueryData(['import', state.id], response);
  const reorder = useMutation({
    mutationFn: () => api.patchImport(state.id, { order: state.pages.map((page) => page.id).reverse() }),
    onSuccess: applyState,
    onError: (error) => toast.error(errorMessage(error)),
  });
  const removePage = useMutation({
    mutationFn: (pageId: string) => api.patchImport(state.id, { removePageIds: [pageId] }),
    onSuccess: (response, pageId) => {
      if (coverPageId === pageId) setCoverPageId(null);
      applyState(response);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const commit = useMutation({
    mutationFn: (body: ImportCommit) => api.commitImport(state.id, body),
    onSuccess: async ({ title, chapterId }) => {
      client.setQueryData(keys.title(title.id), { title });
      await invalidate();
      toast.success(`Chapter ${chapter} of "${title.name}" is in your library.`, {
        action: { label: 'Read now', onClick: () => navigate(`/read/${chapterId}`) },
      });
      navigate(`/library?title=${title.id}`, { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) setFieldErrors(error.fields);
      else setFormError(errorMessage(error));
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (commit.isPending) return;
    const errors: Record<string, string> = {};
    const number = Number(chapter);
    if (chapter.trim() === '' || !Number.isFinite(number) || number < 0) errors.chapterNumber = 'Enter the chapter number, like 12 or 12.5.';
    if (destination === 'new' && name.trim() === '') errors.name = 'Give the title a name.';
    if (destination === 'existing' && !titleId) errors.titleId = 'Choose which title this chapter belongs to.';
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    const body: ImportCommit = {
      chapterNumber: number,
      chapterName: chapterName.trim() === '' ? null : chapterName.trim(),
      ...(coverPageId ? { coverPageId } : {}),
      ...(destination === 'existing'
        ? { titleId }
        : { newTitle: { name: name.trim(), format, shelf, author: author.trim() === '' ? null : author.trim(), genres } }),
    };
    commit.mutate(body);
  };

  const pages = state.pages;
  const busy = reorder.isPending || removePage.isPending;
  const destinationName = destination === 'new' ? name.trim() || 'the new title' : (chosen.data?.title.name ?? 'the chosen title');

  return (
    <form onSubmit={onSubmit} noValidate className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] xl:gap-10">
      <section aria-labelledby="pages-heading" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="pages-heading" className="text-lg font-extrabold tracking-tight">
              {plural(pages.length, 'page')} in reading order
            </h2>
            <p className="mt-0.5 text-sm text-ink-2">Not saved yet. Press a page to use it as the cover.</p>
          </div>
          <Button size="sm" onClick={() => reorder.mutate()} loading={reorder.isPending} disabled={pages.length < 2 || busy}>
            <ArrowDownUp aria-hidden="true" className="size-4" />
            Reverse order
          </Button>
        </div>

        {pages.length === 0 ? (
          <InlineError className="mt-4">Every page was removed. Discard this import and choose the file again.</InlineError>
        ) : (
          <ul className="shelf-scroll mt-4 -mx-4 flex gap-3 px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] lg:overflow-visible lg:px-0">
            {pages.map((page, index) => (
              <li key={page.id} className="w-24 shrink-0 snap-start lg:w-auto">
                <PageThumb
                  page={page}
                  number={index + 1}
                  isCover={coverPageId ? coverPageId === page.id : index === 0}
                  disabled={busy}
                  onCover={() => setCoverPageId(page.id)}
                  onRemove={() => removePage.mutate(page.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside aria-label="Where to save this chapter" className="flex flex-col gap-5 rounded-sheet border border-line bg-layer p-5 lg:sticky lg:top-6">
        {formError && <InlineError>{formError}</InlineError>}

        {existingTitles.length > 0 && (
          <Segmented
            label="Save to"
            value={destination}
            onChange={setDestination}
            options={[
              { value: 'new', label: 'A new title' },
              { value: 'existing', label: 'A title I have' },
            ]}
          />
        )}

        {destination === 'existing' ? (
          <SelectField label="Title" value={titleId} error={fieldErrors.titleId} onChange={(event) => setTitleId(event.target.value)}>
            <option value="">Choose a title</option>
            {existingTitles.map((title) => (
              <option key={title.id} value={title.id}>
                {title.name}
              </option>
            ))}
          </SelectField>
        ) : (
          <>
            <TextField
              label="Title name"
              required
              maxLength={200}
              value={name}
              error={fieldErrors.name ?? fieldErrors['newTitle.name']}
              hint="Taken from the file name. Change it if it is wrong."
              onChange={(event) => setName(event.target.value)}
            />
            <Segmented
              label="Format"
              value={format}
              onChange={setFormat}
              options={[
                { value: 'MANGA', label: 'Manga' },
                { value: 'MANHWA', label: 'Manhwa' },
              ]}
              hint={`PANEL guessed ${state.suggested.format === 'MANHWA' ? 'manhwa' : 'manga'} from the page shapes.`}
            />
            <SelectField label="Shelf" value={shelf} onChange={(event) => setShelf(event.target.value as Shelf)}>
              {SHELVES.map((option) => (
                <option key={option} value={option}>
                  {SHELF_LABEL[option]}
                </option>
              ))}
            </SelectField>
            <TextField label="Author" optional maxLength={120} value={author} onChange={(event) => setAuthor(event.target.value)} />
            <ChipGroup label="Genres" optional options={BRIEF_GENRES} selected={genres} onChange={setGenres} />
          </>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
            <TextField
              label="Chapter"
              required
              inputMode="decimal"
              value={chapter}
              aria-invalid={fieldErrors.chapterNumber ? true : undefined}
              aria-describedby={fieldErrors.chapterNumber ? 'chapter-number-error' : undefined}
              onChange={(event) => {
                setChapterTouched(true);
                setChapter(event.target.value);
              }}
            />
            <TextField label="Chapter name" optional maxLength={200} value={chapterName} onChange={(event) => setChapterName(event.target.value)} />
          </div>
          {/* The number field is narrow, so its message sits under the whole row. */}
          {fieldErrors.chapterNumber && (
            <p id="chapter-number-error" role="alert" className="text-sm text-danger">
              {fieldErrors.chapterNumber}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-line-soft pt-5">
          <p className="text-sm text-ink-2">
            Saves {plural(pages.length, 'page')} as chapter {chapter || '?'} of {destinationName}.
          </p>
          <Button type="submit" variant="primary" size="lg" block loading={commit.isPending} disabled={pages.length === 0 || busy}>
            Save to library
          </Button>
          <Button variant="ghost" block onClick={onDiscard} loading={discarding} disabled={commit.isPending}>
            Discard import
          </Button>
        </div>
      </aside>
    </form>
  );
}

interface ThumbProps {
  page: ImportPage;
  number: number;
  isCover: boolean;
  disabled: boolean;
  onCover: () => void;
  onRemove: () => void;
}

function PageThumb({ page, number, isCover, disabled, onCover, onRemove }: ThumbProps) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onCover}
        aria-pressed={isCover}
        aria-label={`Page ${number}, ${page.name}. ${isCover ? 'Used as the cover.' : 'Use as the cover.'}`}
        className={cn(
          'pressable block w-full overflow-hidden rounded-control bg-card outline-2 outline-offset-2',
          isCover ? 'outline-accent' : 'outline-transparent',
        )}
      >
        <img src={page.thumbUrl} alt="" loading="lazy" decoding="async" className="aspect-[2/3] w-full object-cover object-top" />
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove page ${number}`}
        title="Remove this page"
        className="pressable absolute top-1 right-1 grid size-7 place-items-center rounded-full bg-ground/85 text-ink hover:bg-danger hover:text-ground disabled:opacity-45"
      >
        <X className="size-4" />
      </button>
      <p className="tabular mt-1.5 flex items-baseline justify-between gap-2 text-xs text-ink-3">
        <span className="font-bold text-ink-2">{number}</span>
        {isCover && <span className="font-bold text-accent">Cover</span>}
      </p>
    </div>
  );
}
