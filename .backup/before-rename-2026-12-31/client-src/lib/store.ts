import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Prefs {
  libraryView: 'grid' | 'list';
  setLibraryView: (view: 'grid' | 'list') => void;
  /** The chapter source chosen for a catalogue title, by the title's id. A title not here is read from the source with the most chapters. */
  sources: Record<number, string>;
  setSource: (catalogId: number, key: string) => void;
}

/** Interface preferences that belong to this browser, not to the account. */
export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      libraryView: 'grid',
      setLibraryView: (libraryView) => set({ libraryView }),
      sources: {},
      setSource: (catalogId, key) => set((state) => ({ sources: { ...state.sources, [catalogId]: key } })),
    }),
    { name: 'panel:prefs', version: 1 },
  ),
);
