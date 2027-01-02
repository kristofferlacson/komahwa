import { useMemo } from 'react';
import { toast } from 'sonner';
import type { CatalogTitle, TitleSummary } from '@shared/contract.ts';
import { useAccountPrompt } from '@/components/AccountPrompt.tsx';
import { errorMessage } from './api.ts';
import { useAccount } from './auth.ts';
import { compactCount, FORMAT_LABEL, MATURITY_LABEL, PUBLICATION_LABEL } from './format.ts';
import { useAddFromCatalog, useAdds, useTitles } from './queries.ts';
import { openLibraryDrawer, useLibraryDrawer } from './store.ts';

/** A title that is on its way into the library, as it will stand there. Until the server has answered, its `id` is empty. */
const arriving = (title: CatalogTitle): TitleSummary => ({
  ...title,
  id: '',
  catalogId: title.id,
  tags: [],
  isSample: false,
  shelf: 'PLAN_TO_READ',
  favorite: false,
  rating: null,
  chapterCount: 0,
  chaptersRead: 0,
  secondsRead: 0,
  position: null,
  nextChapterId: null,
  createdAt: new Date().toISOString(),
});

/** The reader's library titles that came from the catalogue, by catalogue id, those being added right now included. Empty for visitors. */
export function useLibraryIndex(): Map<number, TitleSummary> {
  const { signedIn } = useAccount();
  const library = useTitles();
  const adds = useAdds();
  return useMemo(() => {
    const index = new Map<number, TitleSummary>();
    if (!signedIn) return index;
    for (const { title, status } of adds) if (status === 'pending') index.set(title.id, arriving(title));
    for (const title of library.data?.titles ?? []) {
      if (title.catalogId !== null) index.set(title.catalogId, title);
    }
    return index;
  }, [library.data, adds, signedIn]);
}

/** What an Add button hands over: the title, and the button itself so a prompt can open beside it. */
export type AddToLibrary = (title: CatalogTitle, pressed: Element) => void;

/**
 * "Add to Library" for any catalogue title. It counts as added from the press on: the library drawer
 * opens to confirm it, and saving goes on behind that. A visitor is told why it needs an account,
 * right where they pressed, and offered both ways in; they are never moved off the page they are browsing.
 */
export function useAddToLibrary(): AddToLibrary {
  const { signedIn } = useAccount();
  const askForAccount = useAccountPrompt((state) => state.ask);
  const { mutate } = useAddFromCatalog((error, title) => {
    // While the drawer is open on the title, it says so itself.
    const { open, added } = useLibraryDrawer.getState();
    if (open && added?.id === title.id) return;
    toast.error(`${title.name} was not added. ${errorMessage(error)}`, { action: { label: 'Try again', onClick: () => mutate(title) } });
  });

  return (title, pressed) => {
    if (!signedIn) {
      askForAccount(pressed);
      return;
    }
    // Asked for now: the button is gone once it has answered.
    const place = pressed.parentElement;
    mutate(title);
    // The button answers in a frame of its own, and the drawer opens after that one is drawn. Opening it is far more work, which on a slow phone the answer would have to wait for.
    window.setTimeout(() => requestAnimationFrame(() => window.setTimeout(openLibraryDrawer, 0, title, place)));
  };
}

type Fact = 'mature' | 'format' | 'year' | 'status' | 'readers';

/** The facts worth a glance, one string each, skipping whatever is unknown. */
export function catalogFacts(title: CatalogTitle, parts: Fact[]): string[] {
  const text: Record<Fact, string | null> = {
    mature: MATURITY_LABEL[title.maturity],
    format: FORMAT_LABEL[title.format],
    year: title.releaseYear ? String(title.releaseYear) : null,
    status: title.publicationStatus === 'UNKNOWN' ? null : PUBLICATION_LABEL[title.publicationStatus],
    readers: title.popularity > 0 ? `${compactCount(title.popularity)} readers` : null,
  };
  return parts.map((part) => text[part]).filter((fact): fact is string => Boolean(fact));
}

/** "Manhwa · 2024 · Ongoing": the same facts on one line, for places that never wrap. */
export function catalogMeta(title: CatalogTitle, parts: Fact[]): string {
  return catalogFacts(title, parts).join(' · ');
}

