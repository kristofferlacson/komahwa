import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { MatureLevel } from '@shared/contract.ts';

interface Prefs {
  libraryView: 'grid' | 'list';
  setLibraryView: (view: 'grid' | 'list') => void;
  /** The chapter source chosen for a catalogue title, by the title's id. A title not here is read from the source with the most chapters. */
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

/** A visitor's own choice about mature titles. It goes when the tab does, so the next person on this browser starts without them. */
export const useGuestMature = create<{ level?: MatureLevel }>()(
  persist(() => ({}), { name: 'panel:mature', storage: createJSONStorage(() => sessionStorage) }),
);
