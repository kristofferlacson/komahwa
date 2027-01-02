import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CatalogTitle, MatureLevel } from '@shared/contract.ts';

interface Prefs {
  libraryView: 'grid' | 'list';
  setLibraryView: (view: 'grid' | 'list') => void;
  /** The chapter source chosen for a catalogue title that is not in the library, by the title's id. A library title has its own. One with no choice is read from the source with the most chapters. */
  sources: Record<number, string>;
  setSource: (catalogId: number, key: string) => void;
  /** How far past general titles each account chose to go, by the account's id. An account that is not here sees none of them. */
  mature: Record<string, MatureLevel | undefined>;
  setMature: (accountId: string, level: MatureLevel | undefined) => void;
}

/** Interface preferences kept in this browser, not with the account. */
export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      libraryView: 'grid',
      setLibraryView: (libraryView) => set({ libraryView }),
      sources: {},
      setSource: (catalogId, key) => set((state) => ({ sources: { ...state.sources, [catalogId]: key } })),
      mature: {},
      setMature: (accountId, level) => set((state) => ({ mature: { ...state.mature, [accountId]: level } })),
    }),
    { name: 'panel:prefs', version: 1 },
  ),
);

/** The library drawer. What opens it, the navigation and every "Add to Library", is far from where it is drawn. `added` is the title it was opened to confirm, and `place` the part of the page that was asked for it in. */
export const useLibraryDrawer = create<{ open: boolean; added: CatalogTitle | null; place: Element | null }>(() => ({ open: false, added: null, place: null }));
export const openLibraryDrawer = (added: CatalogTitle | null = null, place: Element | null = null) =>
  useLibraryDrawer.setState((now) => ({ open: true, added, place: now.open ? now.place : place }));
// It keeps what it shows while it slides away.
export const closeLibraryDrawer = () => useLibraryDrawer.setState({ open: false });

/** A visitor's own choice about mature titles. It goes when the tab does, so the next person on this browser starts without them. */
export const useGuestMature = create<{ level?: MatureLevel }>()(
  persist(() => ({}), { name: 'panel:mature', storage: createJSONStorage(() => sessionStorage) }),
);
