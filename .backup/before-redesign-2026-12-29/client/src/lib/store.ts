import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Prefs {
  libraryView: 'grid' | 'list';
  navCollapsed: boolean;
  setLibraryView: (view: 'grid' | 'list') => void;
  toggleNav: () => void;
}

/** Interface preferences that belong to this browser, not to the account. */
export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      libraryView: 'grid',
      navCollapsed: false,
      setLibraryView: (libraryView) => set({ libraryView }),
      toggleNav: () => set((state) => ({ navCollapsed: !state.navCollapsed })),
    }),
    { name: 'panel:prefs', version: 1 },
  ),
);
