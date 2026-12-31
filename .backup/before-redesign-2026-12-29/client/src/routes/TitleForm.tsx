import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BRIEF_GENRES } from '@shared/contract.ts';
import type { Format, PublicationStatus, Shelf, TitleDetail, TitleInput } from '@shared/contract.ts';
import { Page } from '@/app/AppShell.tsx';
import { api, ApiError, errorMessage } from '@/lib/api.ts';
import { PUBLICATION_LABEL, SHELF_LABEL, SHELVES } from '@/lib/format.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { keys, useInvalidateLibrary, useTitle } from '@/lib/queries.ts';
import { Button, buttonClass } from '@/components/Button.tsx';
import { ChipGroup, Segmented, SelectField, TextArea, TextField } from '@/components/Field.tsx';
import { ErrorState, InlineError, Skeleton } from '@/components/States.tsx';

interface Draft {
  name: string;
  format: Format;
  shelf: Shelf;
  author: string;
  artist: string;
  publicationStatus: PublicationStatus;
  releaseYear: string;
  genres: string[];
  tags: string;
  description: string;
}

const EMPTY: Draft = {
  name: '',
  format: 'MANGA',
  shelf: 'PLAN_TO_READ',
  author: '',
  artist: '',
  publicationStatus: 'UNKNOWN',
  releaseYear: '',
  genres: [],
  tags: '',
  description: '',
};

function draftFrom(title: TitleDetail): Draft {
  return {
    name: title.name,
    format: title.format,
    shelf: title.shelf,
    author: title.author ?? '',
    artist: title.artist ?? '',
    publicationStatus: title.publicationStatus,
    releaseYear: title.releaseYear ? String(title.releaseYear) : '',
    genres: title.genres,
    tags: title.tags.join(', '),
    description: title.description ?? '',
  };
}

function toInput(draft: Draft): TitleInput {
  const text = (value: string) => (value.trim() === '' ? null : value.trim());
  return {
    name: draft.name.trim(),
    format: draft.format,
    shelf: draft.shelf,
    author: text(draft.author),
    artist: text(draft.artist),
    publicationStatus: draft.publicationStatus,
    releaseYear: draft.releaseYear.trim() === '' ? null : Number(draft.releaseYear),
    genres: draft.genres,
    tags: draft.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    description: text(draft.description),
  };
}

export function TitleNew() {
  useDocumentTitle('Add a title');
  return (
    <TitleFormPage
      heading="Add a title"
      lead="A title holds chapters. Add it now and import chapters into it later. If you import a file first, PANEL creates the title for you."
      initial={EMPTY}
      submitLabel="Add to library"
      backTo="/library"
      submit={(input) => api.createTitle(input)}
      doneMessage={(title) => `"${title.name}" is in your library.`}
    />
  );
}

export function TitleEdit() {
  useDocumentTitle('Edit details');
  const { titleId = '' } = useParams();
  const query = useTitle(titleId);

  if (query.isPending) {
    return (
      <Page narrow>
        <div aria-busy="true" aria-label="Loading title" className="flex flex-col gap-5">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-28" />
        </div>
      </Page>
    );
  }
  if (query.isError) {
    return (
      <Page narrow>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Page>
    );
  }
  const title = query.data.title;
  return (
    <TitleFormPage
      key={title.id}
      heading="Edit details"
      lead={`Changes apply to "${title.name}" in your library only.`}
      initial={draftFrom(title)}
      submitLabel="Save changes"
      backTo={`/library?title=${title.id}`}
      submit={(input) => api.patchTitle(title.id, input)}
      doneMessage={() => 'Details saved.'}
    />
  );
}

interface FormPageProps {
  heading: string;
  lead: string;
  initial: Draft;
  submitLabel: string;
  backTo: string;
  submit: (input: TitleInput) => Promise<{ title: TitleDetail }>;
  doneMessage: (title: TitleDetail) => string;
}

function TitleFormPage({ heading, lead, initial, submitLabel, backTo, submit, doneMessage }: FormPageProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const invalidate = useInvalidateLibrary();
  const [draft, setDraft] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: async ({ title }) => {
      client.setQueryData(keys.title(title.id), { title });
      await invalidate();
      toast.success(doneMessage(title));
      navigate(`/library?title=${title.id}`);
    },
    onError: (error) => {
      // The draft stays exactly as typed; only the messages change.
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) setFieldErrors(error.fields);
      else setFormError(errorMessage(error));
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const errors: Record<string, string> = {};
    if (draft.name.trim() === '') errors.name = 'Give the title a name.';
    const year = draft.releaseYear.trim();
    if (year !== '' && (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > new Date().getFullYear() + 1)) {
      errors.releaseYear = 'Enter a four-digit year, like 2019.';
    }
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length === 0) mutation.mutate(toInput(draft));
  };

  return (
    <Page narrow>
      <Link to={backTo} className="inline-flex items-center gap-2 text-base font-bold text-ink-2 transition-colors duration-150 hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to Library
      </Link>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight">{heading}</h1>
      <p className="mt-2 max-w-[60ch] text-md leading-relaxed text-ink-2">{lead}</p>

      <form onSubmit={onSubmit} noValidate className="mt-8 flex flex-col gap-6">
        {formError && <InlineError>{formError}</InlineError>}

        <TextField label="Name" required autoFocus maxLength={200} value={draft.name} error={fieldErrors.name} onChange={(event) => set('name', event.target.value)} />

        <div className="grid gap-6 sm:grid-cols-2">
          <Segmented
            label="Format"
            value={draft.format}
            onChange={(format) => set('format', format)}
            options={[
              { value: 'MANGA', label: 'Manga' },
              { value: 'MANHWA', label: 'Manhwa' },
            ]}
            hint="Manga reads page by page. Manhwa scrolls as one tall strip."
          />
          <SelectField label="Shelf" value={draft.shelf} error={fieldErrors.shelf} onChange={(event) => set('shelf', event.target.value as Shelf)}>
            {SHELVES.map((shelf) => (
              <option key={shelf} value={shelf}>
                {SHELF_LABEL[shelf]}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <TextField label="Author" optional maxLength={120} value={draft.author} error={fieldErrors.author} onChange={(event) => set('author', event.target.value)} />
          <TextField label="Artist" optional maxLength={120} value={draft.artist} error={fieldErrors.artist} onChange={(event) => set('artist', event.target.value)} />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <SelectField
            label="Publication status"
            value={draft.publicationStatus}
            error={fieldErrors.publicationStatus}
            onChange={(event) => set('publicationStatus', event.target.value as PublicationStatus)}
          >
            {(Object.keys(PUBLICATION_LABEL) as PublicationStatus[]).map((status) => (
              <option key={status} value={status}>
                {PUBLICATION_LABEL[status]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Release year"
            optional
            inputMode="numeric"
            maxLength={4}
            placeholder="2019"
            value={draft.releaseYear}
            error={fieldErrors.releaseYear}
            onChange={(event) => set('releaseYear', event.target.value)}
          />
        </div>

        <ChipGroup label="Genres" optional options={BRIEF_GENRES} selected={draft.genres} onChange={(genres) => set('genres', genres)} />

        <TextField
          label="Tags"
          optional
          hint="Separate tags with commas, like: time travel, found family."
          value={draft.tags}
          error={fieldErrors.tags}
          onChange={(event) => set('tags', event.target.value)}
        />

        <TextArea
          label="Description"
          optional
          rows={4}
          maxLength={4000}
          value={draft.description}
          error={fieldErrors.description}
          onChange={(event) => set('description', event.target.value)}
        />

        <div className="flex flex-wrap justify-end gap-3 border-t border-line-soft pt-6">
          <Link to={backTo} className={buttonClass({ variant: 'ghost' })}>
            Cancel
          </Link>
          <Button type="submit" variant="primary" loading={mutation.isPending}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Page>
  );
}
