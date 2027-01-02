import { useEffect } from 'react';
import { QueryClient, queryOptions, useInfiniteQuery, useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CatalogQuery, CatalogTitle, CatalogTitleResponse, ChapterDetail, MatureLevel, TitleDetail, TitleListResponse, TitlePatch, TitleResponse } from '@shared/contract.ts';
import { api, ApiError } from './api.ts';
import { useAccount } from './auth.ts';
import { forgetVisit, lastVisit } from './lastVisit.ts';
import { useMature } from './mature.ts';
import { usePrefs } from './store.ts';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      refetchOnWindowFocus: true,
      // A missing record or an expired session will not fix itself on retry.
      retry: (failures, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failures < 2,
    },
    // A change that cannot be saved says so at once. It does not wait, unseen, for the connection to come back.
    mutations: { networkMode: 'always' },
  },
});

export const keys = {
  titles: ['titles'] as const,
  title: (id: string) => ['title', id] as const,
  chapter: (id: string) => ['chapter', id] as const,
  // Everything under 'catalog' is public, and the same for everyone who chose to see as much of it ('mature').
  catalogHome: (mature?: MatureLevel) => ['catalog', 'home', mature ?? null] as const,
  catalogSuggestions: (q: string, mature?: MatureLevel) => ['catalog', 'suggest', q, mature ?? null] as const,
  catalogTitles: (query: CatalogQuery) => ['catalog', 'titles', query] as const,
  catalogTitle: (id: number, mature?: MatureLevel) => ['catalog', 'title', id, mature ?? null] as const,
  catalogChapters: (id: number, source?: string, mature?: MatureLevel) => ['catalog', 'chapters', id, source ?? null, mature ?? null] as const,
  catalogChapter: (id: string, number: string, source?: string, mature?: MatureLevel) => ['catalog', 'chapter', id, number, source ?? null, mature ?? null] as const,
};

const SHARED_KEYS = new Set<unknown>(['catalog']);

/**
 * Drops everything cached for the account, so the next person on this browser never sees it.
 * The public catalogue stays: nothing in it says who asked. Call it once nobody is signed in;
 * by then the personal screens are gone or switched off, so nothing refetches.
 */
export function forgetAccountData() {
  queryClient.removeQueries({ predicate: (query) => !SHARED_KEYS.has(query.queryKey[0]) });
  queryClient.getMutationCache().clear();
  forgetVisit();
}

/**
 * The reader's whole library, in one list. Home, Library, the drawer and the marks on covers all show
 * this one, so it is asked for once, and until the answer is there it is as the last visit left it.
 * Off for visitors, who have none.
 */
export function useTitles() {
  const { signedIn, pending } = useAccount();
  return useQuery({
    queryKey: keys.titles,
    queryFn: api.titles,
    enabled: signedIn && !pending,
    initialData: () => {
      const visit = lastVisit();
      return visit ? { titles: visit.titles } : undefined;
    },
    initialDataUpdatedAt: 0,
  });
}

const titleQuery = (id: string) =>
  queryOptions({
    queryKey: keys.title(id),
    queryFn: async () => {
      const answer = await api.title(id);
      // Opening a title can turn up new chapters. The library's list gets to know of them too.
      showTitle(id, answer.title);
      return answer;
    },
  });
/** A library title in full, with its chapters. */
export const useTitle = (id: string | null) => useQuery({ ...titleQuery(id ?? ''), enabled: id !== null });

// Nothing about a chapter changes while it is open, so it is only fetched again when the reader asks.
const chapterQuery = (id: string) => queryOptions({ queryKey: keys.chapter(id), queryFn: () => api.chapter(id), staleTime: 0, refetchOnWindowFocus: false });
/** A chapter straight from the catalogue, read without an account. */
const catalogChapterQuery = (catalogId: string, number: string, source?: string, level?: MatureLevel) =>
  queryOptions({
    queryKey: keys.catalogChapter(catalogId, number, source, level),
    queryFn: () => api.catalogChapter(catalogId, number, source, level),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

export const useChapter = (id: string) => useQuery(chapterQuery(id));

/** The chapter source chosen in this browser for a catalogue title that is not in the library, if one was. */
export const useSourcePick = (catalogId: number): string | undefined => usePrefs((state) => state.sources[catalogId]);

export function useCatalogChapter(catalogId: string, number: string, enabled: boolean) {
  const source = useSourcePick(Number(catalogId));
  const { level, ready } = useMature();
  return useQuery({ ...catalogChapterQuery(catalogId, number, source, level), enabled: enabled && ready });
}

/**
 * Fetches a chapter before it is opened, with the picture of the page it opens on, so that opening
 * it shows that page at once. `id` is a chapter of the reader's own or, with `catalogId`, the
 * number of one straight from the catalogue. Without an `id` there is nothing to fetch.
 */
export function useReadyChapter(id: string | null | undefined, catalogId?: string) {
  const client = useQueryClient();
  const source = useSourcePick(Number(catalogId));
  const { level, ready } = useMature();
  useEffect(() => {
    if (!id || !ready) return;
    const chapter = catalogId ? client.fetchQuery(catalogChapterQuery(catalogId, id, source, level)) : client.fetchQuery(chapterQuery(id));
    chapter.then(
      ({ chapter: { pages, position } }) => {
        const [first, second] = pages.slice(position?.pageIndex ?? 0);
        if (!first) return;
        const picture = new Image();
        // On a phone the first page can leave room under it. Then the one after it is in view too.
        picture.onload = () => {
          if (second && (picture.height / picture.width) * innerWidth < innerHeight) new Image().src = second.url;
        };
        picture.src = first.url;
      },
      // Nobody asked for it yet. Should it fail again when it is opened, the reader says so.
      () => {},
    );
  }, [client, id, catalogId, source, level, ready]);
}

/* ------------------------------------------------------ changing the library */

/*
  A change shows at once, and the server's answer to it says how the title is now. So nothing is
  asked for again afterwards: the database is far away, and every question to it is a trip.
*/

/** What the library's list has of a title: everything but what only its own record shows. */
const listed = <T extends Partial<TitleDetail>>({ chapters: _chapters, description: _description, notes: _notes, releaseYear: _releaseYear, source: _source, ...summary }: T) => summary;

/** Changes what is shown of a library title, wherever it is shown. */
function showTitle(id: string, change: Partial<TitleDetail>) {
  queryClient.setQueryData<TitleListResponse>(keys.titles, (old) => old && { titles: old.titles.map((title) => (title.id === id ? { ...title, ...listed(change) } : title)) });
  queryClient.setQueryData<TitleResponse>(keys.title(id), (old) => old && { title: { ...old.title, ...change } });
}

const isLibrary = (queryKey: readonly unknown[]) => queryKey[0] === 'titles' || queryKey[0] === 'title';

/** Gives up on what was asked for before a change, since the answer would undo it. What nothing is shown of yet may finish. */
const dropOldReads = () => queryClient.cancelQueries({ predicate: ({ queryKey, state }) => isLibrary(queryKey) && state.data !== undefined });

/** Puts a title, as the server just described it, into the library that is shown. */
export async function keepTitle(title: TitleDetail) {
  await dropOldReads();
  queryClient.setQueryData<TitleResponse>(keys.title(title.id), { title });
  const list = queryClient.setQueryData<TitleListResponse>(keys.titles, (old) => old && { titles: [listed(title), ...old.titles.filter(({ id }) => id !== title.id)] });
  if (!list) void queryClient.invalidateQueries({ queryKey: keys.titles });
}

/** Reads the library again, after something that only the server can work out. */
export const refreshLibrary = () => queryClient.invalidateQueries({ predicate: ({ queryKey }) => isLibrary(queryKey) });

/**
 * Moves the reader's place in what is shown of a title, by the server's own rule: a finished chapter
 * hands over to the next one that is not. So whatever they go to from the reader already has it.
 */
export function showPlace({ id, number, name, titleId, pages }: ChapterDetail, pageIndex: number, completed: boolean) {
  const title = queryClient.getQueryData<TitleResponse>(keys.title(titleId))?.title;
  const chapters = title?.chapters ?? [];
  const done = completed || chapters.some((chapter) => chapter.id === id && chapter.read);
  const next = done ? chapters.find((chapter) => chapter.number > number && !chapter.read) : undefined;
  const at = next ? { ...next, pageIndex: 0 } : { id, number, name, pageIndex, pageCount: pages.length };
  showTitle(titleId, {
    nextChapterId: at.id,
    position: { chapterId: at.id, chapterNumber: at.number, chapterName: at.name, pageIndex: at.pageIndex, pageCount: at.pageCount, percent: title?.position?.percent ?? 0, updatedAt: new Date().toISOString() },
  });
}

/** Patches a title and shows the change at once; a failed save puts the old value back. */
export function usePatchTitle(id: string) {
  const mutationKey = ['patch-title', id];
  return useMutation({
    mutationKey,
    // Several changes can be made in a row (favorite, then rating). They are sent one after the other, so no reply undoes a later change.
    scope: { id: mutationKey.join(' ') },
    mutationFn: (patch: TitlePatch) => api.patchTitle(id, patch),
    onMutate: async (patch) => {
      await dropOldReads();
      const before =
        queryClient.getQueryData<TitleResponse>(keys.title(id))?.title ?? queryClient.getQueryData<TitleListResponse>(keys.titles)?.titles.find((title) => title.id === id);
      showTitle(id, patch);
      return before;
    },
    onError: (_error, _patch, before) => before && showTitle(id, before),
    onSuccess: ({ title }, patch) => {
      // A chapter that was fetched ahead still has the pages of the source from before.
      if (patch.source !== undefined) queryClient.removeQueries({ queryKey: ['chapter'] });
      // Only the last reply knows of every change.
      return queryClient.isMutating({ mutationKey }) === 1 ? keepTitle(title) : undefined;
    },
  });
}

export function useDeleteTitle() {
  return useMutation({
    mutationFn: (id: string) => api.deleteTitle(id),
    onSuccess: async (_data, id) => {
      await dropOldReads();
      queryClient.setQueryData<TitleListResponse>(keys.titles, (old) => old && { titles: old.titles.filter((title) => title.id !== id) });
      // Mark the record stale without refetching it: the panel showing it is about to close,
      // and a refetch now would only ask for something that no longer exists.
      void queryClient.invalidateQueries({ queryKey: keys.title(id), refetchType: 'none' });
    },
  });
}

export const useDeleteChapter = () => useMutation({ mutationFn: api.deleteChapter, onSuccess: refreshLibrary });

const ADDING = ['add-title'];

/** Adds a catalogue title to the library. `useAdds` tells how that is going, to whoever wants to know. */
export function useAddFromCatalog(onError?: (error: Error, title: CatalogTitle) => void) {
  return useMutation({
    mutationKey: ADDING,
    mutationFn: ({ id }: CatalogTitle) => api.addFromCatalog(id, usePrefs.getState().sources[id]),
    onSuccess: async ({ title }) => {
      await keepTitle(title);
      // The server did not wait for chapters it had yet to look up. Opening the title does wait, so that is done right away, behind what is shown.
      if (title.chapterCount === 0) void queryClient.prefetchQuery({ ...titleQuery(title.id), staleTime: 0 });
    },
    onError,
  });
}

/** Every title that was added since the page was opened, and how that went, the last one last. */
export const useAdds = () =>
  useMutationState({ filters: { mutationKey: ADDING }, select: ({ state }) => ({ title: state.variables as CatalogTitle, status: state.status, error: state.error }) });

export function useSample() {
  const client = useQueryClient();
  // Samples touch every personal list. The public catalogue is unaffected, so it is left alone.
  const refreshAll = () => client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'catalog' });
  const load = useMutation({ mutationFn: api.loadSample, onSuccess: refreshAll });
  const remove = useMutation({ mutationFn: api.removeSample, onSuccess: refreshAll });
  return { load, remove };
}

/* --------------------------------------------------------------- catalog */

// The catalogue changes slowly, and the server caches it too.
const CATALOG_STALE = 5 * 60_000;

/**
 * The general titles that came by in a list. A title's page opens with what is known here while the
 * rest of it is fetched. A mature title's page waits for the server, which looks at it once more.
 */
const cards = new Map<number, CatalogTitle>();
function note(titles: CatalogTitle[]) {
  for (const title of titles) if (title.maturity === 'general') cards.set(title.id, title);
}

const listTitles = async (query: CatalogQuery) => {
  const list = await api.catalogTitles(query);
  note(list.titles);
  return list;
};

export function useCatalogHome() {
  const { level, ready } = useMature();
  return useQuery({
    queryKey: keys.catalogHome(level),
    queryFn: async () => {
      const home = await api.catalogHome(level);
      Object.values(home).forEach(note);
      return home;
    },
    staleTime: CATALOG_STALE,
    enabled: ready,
  });
}

/**
 * Titles for a name that is still being typed, for the suggestions under a search field. It asks
 * for the same first page Browse would, so going on to Browse costs the catalogue nothing more.
 * The last answer stays up while the next one is on its way, so the list does not blink. Not when
 * the choice about mature titles changed: then nothing of the old answer may stay.
 */
export function useCatalogSuggestions(q: string) {
  const { level, ready } = useMature();
  return useQuery({
    queryKey: keys.catalogSuggestions(q, level),
    queryFn: () => listTitles({ q, mature: level }),
    enabled: ready && q.length >= 2,
    staleTime: CATALOG_STALE,
    placeholderData: (previous, last) => (last?.queryKey[3] === (level ?? null) ? previous : undefined),
  });
}

/** One page at a time; the next one is asked for on the way down the list. */
export function useCatalogTitles(query: CatalogQuery) {
  const { level, ready } = useMature();
  return useInfiniteQuery({
    queryKey: keys.catalogTitles({ ...query, mature: level }),
    queryFn: ({ pageParam }) => listTitles({ ...query, mature: level, page: String(pageParam) }),
    enabled: ready,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    // The list stays as it was scrolled through, also for someone who comes back to it after reading for a while. Asking for all its pages again would only shuffle it.
    staleTime: Infinity,
    gcTime: 60 * 60_000,
    // Keep the last results on screen while a changed filter loads, so the grid does not blank. Not when the choice about mature titles changed.
    placeholderData: (previous, last) => (last?.queryKey[2].mature === level ? previous : undefined),
  });
}

/** A catalogue title. One opened from a list is there at once as that list had it (`isPlaceholderData`), without what only its own page tells. */
export function useCatalogTitle(id: number | null) {
  const { level, ready } = useMature();
  return useQuery({
    queryKey: keys.catalogTitle(id ?? 0, level),
    queryFn: async () => {
      const answer = await api.catalogTitle(id as number, level);
      note(answer.title.similar);
      return answer;
    },
    enabled: ready && id !== null,
    staleTime: CATALOG_STALE,
    placeholderData: (): CatalogTitleResponse | undefined => {
      const card = cards.get(id ?? 0);
      return card && { title: { ...card, bannerUrl: null, volumeCount: null, tags: [], otherNames: [], sourceUrl: '', sourceName: 'AniList', similar: [] } };
    },
  });
}

/**
 * What the chapter sources have to read for a catalogue title, built on `source`, or on the one with
 * the most chapters when that is left out. The last list stays up while a changed choice loads.
 */
export function useCatalogChapters(id: number, source: string | undefined, enabled = true) {
  const { level, ready } = useMature();
  return useQuery({
    queryKey: keys.catalogChapters(id, source, level),
    queryFn: () => api.catalogChapters(id, source, level),
    staleTime: CATALOG_STALE,
    enabled: enabled && ready,
    placeholderData: (previous, last) => (last?.queryKey[2] === id ? previous : undefined),
    // The list from last time, or what is in of a first one, is shown at once. The server is putting a new one together, so it is asked for that shortly, a few times at most and less often each time.
    refetchInterval: ({ state }) => (state.data?.refreshing && state.dataUpdateCount < 4 ? state.dataUpdateCount * 1_000 : false),
  });
}
