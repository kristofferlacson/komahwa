import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import type { CatalogTitle, TitleSummary } from '@shared/contract.ts';
import { useAccountPrompt } from '@/components/AccountPrompt.tsx';
import { errorMessage } from './api.ts';
import { useAccount } from './auth.ts';
import { sheetColor } from './color.ts';
import { compactCount, FORMAT_LABEL, PUBLICATION_LABEL, scoreLabel } from './format.ts';
import { useAddFromCatalog, useTitles } from './queries.ts';

/** The reader's library titles that came from the catalogue, by catalogue id. Empty for visitors. */
export function useLibraryIndex(): Map<number, TitleSummary> {
  const { signedIn } = useAccount();
  const library = useTitles({}, signedIn);
  return useMemo(() => {
    const index = new Map<number, TitleSummary>();
    if (!signedIn) return index;
    for (const title of library.data?.titles ?? []) {
      if (title.catalogId !== null) index.set(title.catalogId, title);
    }
    return index;
  }, [library.data, signedIn]);
}

/** What an Add button hands over: the title, and the button itself so a prompt can open beside it. */
export type AddToLibrary = (title: Pick<CatalogTitle, 'id' | 'name'>, pressed: Element) => void;

/**
 * "Add to Library" for any catalogue title. A visitor is told why it needs an account, right where
 * they pressed, and offered both ways in; they are never moved off the page they are browsing.
 */
export function useAddToLibrary() {
  const { signedIn } = useAccount();
  const navigate = useNavigate();
  const askForAccount = useAccountPrompt((state) => state.ask);
  const mutation = useAddFromCatalog();

  const add: AddToLibrary = (title, pressed) => {
    if (!signedIn) {
      askForAccount(pressed);
      return;
    }
    mutation.mutate(title.id, {
      onSuccess: (data) =>
        toast.success(`${title.name} is in your library.`, {
          action: { label: 'Open', onClick: () => navigate(`/library?title=${data.title.id}`) },
        }),
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  return { add, addingId: mutation.isPending ? (mutation.variables ?? null) : null };
}

type Fact = 'format' | 'year' | 'status' | 'score' | 'readers';

/** The facts worth a glance, one string each, skipping whatever is unknown. */
export function catalogFacts(title: CatalogTitle, parts: Fact[]): string[] {
  const text: Record<Fact, string | null> = {
    format: FORMAT_LABEL[title.format],
    year: title.releaseYear ? String(title.releaseYear) : null,
    status: title.publicationStatus === 'UNKNOWN' ? null : PUBLICATION_LABEL[title.publicationStatus],
    score: title.score ? scoreLabel(title.score) : null,
    readers: title.popularity > 0 ? `${compactCount(title.popularity)} readers` : null,
  };
  return parts.map((part) => text[part]).filter((fact): fact is string => Boolean(fact));
}

/** "Manhwa · 2024 · Ongoing": the same facts on one line, for places that never wrap. */
export function catalogMeta(title: CatalogTitle, parts: Fact[]): string {
  return catalogFacts(title, parts).join(' · ');
}

/** Hands a cover's colour to a `.sheet`, as the stock that title is printed on. Without one the sheet stays plain. */
export function sheetStyle(color: string | null | undefined): CSSProperties | undefined {
  const sheet = sheetColor(color);
  return sheet ? ({ '--sheet': sheet } as CSSProperties) : undefined;
}
