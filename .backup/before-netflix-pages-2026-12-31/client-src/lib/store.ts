import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Prefs {
  libraryView: 'grid' | 'list';
  setLibraryView: (view: 'grid' | 'list') => void;
}

/** Interface preferences that belong to this browser, not to the account. */
export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      libraryView: 'grid',
      setLibraryView: (libraryView) => set({ libraryView }),
    }),
    { name: 'panel:prefs', version: 1 },
  ),
);
