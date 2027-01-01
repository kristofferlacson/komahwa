import { useEffect } from 'react';
import { QueryClient, queryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BookmarkListResponse, CatalogLinkResponse, CatalogQuery, CatalogTitle, CatalogTitleResponse, MatureLevel, TitlePatch, TitleQuery, TitleResponse } from '@shared/contract.ts';
import { api, ApiError } from './api.ts';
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
  },
});

export const keys = {
  home: ['home'] as const,
  titles: (query: TitleQuery) => ['titles', query] as const,
  allTitles: ['titles'] as const,
  title: (id: string) => ['title', id] as const,
  chapter: (id: string) => ['chapter', id] as const,
  bookmarks: ['bookmarks'] as const,
  // Everything under 'catalog' is public, and the same for everyone who chose to see as much of it ('mature').
  catalogHome: (mature?: MatureLevel) => ['catalog', 'home', mature ?? null] as const,
  catalogSuggestions: (q: string, mature?: MatureLevel) => ['catalog', 'suggest', q, mature ?? null] as const,
  catalogTitles: (query: CatalogQuery) => ['catalog', 'titles', query] as const,
  catalogTitle: (id: number, mature?: MatureLevel) => ['catalog', 'title', id, mature ?? null] as const,
  catalogChapters: (id: number, source?: string, mature?: MatureLevel) => ['catalog', 'chapters', id, source ?? null, mature ?? null] as const,
  catalogChapter: (id: string, number: string, source?: string, mature?: MatureLevel) => ['catalog', 'chapter', id, number, source ?? null, mature ?? null] as const,
  /** The reader's own library title for a catalogue entry. Personal, so not under 'catalog'. */
  catalogLink: (catalogId: number, source?: string) => ['catalog-link', catalogId, source ?? null] as const,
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
}

/** The reader's own Home data. Off for visitors, who have none. */
export function useHome(enabled = true) {
  const { level } = useMature();
  return useQuery({ queryKey: [...keys.home, level ?? null], queryFn: () => api.home(level), enabled });
}

export function useTitles(query: TitleQuery, enabled = true) {
  return useQuery({
    queryKey: keys.titles(query),
    queryFn: () => api.titles(query),
    enabled,
    // Keep the previous shelf on screen while the next one loads, so the grid does not blank.
    placeholderData: (previous) => previous,
  });
}

export function useTitle(id: string | null) {
  return useQuery({
    queryKey: keys.title(id ?? ''),
    queryFn: () => api.title(id as string),
    enabled: id !== null,
  });
}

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

/** The pages the reader marked, newest first. */
export function useBookmarks(enabled = true) {
  return useQuery({ queryKey: keys.bookmarks, queryFn: api.bookmarks, enabled });
}

/** Marks a page (`on`) or unmarks it. It stays pending until the list is fresh, so a caller can show `on` meanwhile. */
export function useSetBookmark() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ chapterId, pageIndex, on }: { chapterId: string; pageIndex: number; on: boolean }) =>
      on ? api.addBookmark(chapterId, pageIndex) : api.removeBookmark(chapterId, pageIndex),
    // A page that is unmarked leaves the list at once; if that fails, the fresh list puts it back.
    onMutate: ({ chapterId, pageIndex, on }) => {
      if (on) return;
      client.setQueryData<BookmarkListResponse>(keys.bookmarks, (old) =>
        old && { bookmarks: old.bookmarks.filter((mark) => mark.chapterId !== chapterId || mark.pageIndex !== pageIndex) },
      );
    },
    onSettled: () => client.invalidateQueries({ queryKey: keys.bookmarks }),
  });
}

/** The chapter source the reader chose for a catalogue title in this browser, if they chose one. */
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

/** Refreshes every list a library change can touch. */
export function useInvalidateLibrary() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: keys.home }),
      client.invalidateQueries({ queryKey: keys.allTitles }),
      client.invalidateQueries({ queryKey: ['catalog-link'] }),
    ]);
}

/** Patches a title and shows the change at once; a failed save puts the old value back. */
export function usePatchTitle(id: string) {
  const client = useQueryClient();
  const invalidate = useInvalidateLibrary();
  // Several changes can be in flight at once (favorite, then rating). Only the last one to finish
  // may write server data back, or an earlier reply would briefly undo a later change on screen.
  const mutationKey = ['patch-title', id] as const;
  const isLast = () => client.isMutating({ mutationKey }) === 1;
  return useMutation({
    mutationKey,
    mutationFn: (patch: TitlePatch) => api.patchTitle(id, patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: keys.title(id) });
      const previous = client.getQueryData<TitleResponse>(keys.title(id));
      if (previous) {
        const { coverPageId: _cover, ...visible } = patch;
        client.setQueryData<TitleResponse>(keys.title(id), { title: { ...previous.title, ...visible } as TitleResponse['title'] });
      }
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) client.setQueryData(keys.title(id), context.previous);
    },
    onSuccess: (data) => {
      if (isLast()) client.setQueryData(keys.title(id), data);
    },
    onSettled: () => {
      if (!isLast()) return;
      // Replies can land out of order, so the record is read once more after the last change.
      void client.invalidateQueries({ queryKey: keys.title(id) });
      return invalidate();
    },
  });
}

export function useDeleteTitle() {
  const client = useQueryClient();
  const invalidate = useInvalidateLibrary();
  return useMutation({
    mutationFn: (id: string) => api.deleteTitle(id),
    onSuccess: (_data, id) => {
      // Mark the record stale without refetching it: the panel showing it is about to close,
      // and a refetch now would only ask for something that no longer exists.
      void client.invalidateQueries({ queryKey: keys.title(id), refetchType: 'none' });
      return invalidate();
    },
  });
}

export function useDeleteChapter(titleId: string) {
  const client = useQueryClient();
  const invalidate = useInvalidateLibrary();
  return useMutation({
    mutationFn: (chapterId: string) => api.deleteChapter(chapterId),
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: keys.title(titleId) }), invalidate()]),
  });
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

/** One page at a time; "Show more" asks for the next. */
export function useCatalogTitles(query: CatalogQuery) {
  const { level, ready } = useMature();
  return useInfiniteQuery({
    queryKey: keys.catalogTitles({ ...query, mature: level }),
    queryFn: ({ pageParam }) => listTitles({ ...query, mature: level, page: String(pageParam) }),
    enabled: ready,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    staleTime: CATALOG_STALE,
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
 * What the chapter sources have to read for a catalogue title, built on the source the reader
 * chose for it. Without a choice it is built on `otherwise` (the source a library title is already
 * read from), or on the source with the most chapters. The last list stays up while a changed
 * choice loads.
 */
export function useCatalogChapters(id: number, enabled = true, otherwise?: string | null) {
  const source = useSourcePick(id) ?? otherwise ?? undefined;
  const { level, ready } = useMature();
  return useQuery({
    queryKey: keys.catalogChapters(id, source, level),
    queryFn: () => api.catalogChapters(id, source, level),
    staleTime: CATALOG_STALE,
    enabled: enabled && ready,
    placeholderData: (previous, last) => (last?.queryKey[2] === id ? previous : undefined),
    // The list from last time is shown at once. The server is putting a new one together, so it is asked for that shortly, a few times at most.
    refetchInterval: ({ state }) => (state.data?.refreshing && state.dataUpdateCount < 4 ? 2_500 : false),
  });
}

/** The reader's own library title for a catalogue entry (with its chapters), or null. */
export function useCatalogLink(catalogId: number | null, enabled: boolean) {
  // A choice of source is sent along: the server moves the title's chapters onto it.
  const source = useSourcePick(catalogId ?? 0);
  return useQuery({
    queryKey: keys.catalogLink(catalogId ?? 0, source),
    queryFn: () => api.catalogLink(catalogId as number, source),
    enabled: enabled && catalogId !== null,
    // The title stays "in your library" on screen while a changed choice is applied.
    placeholderData: (previous, last) => (last?.queryKey[1] === catalogId ? previous : undefined),
  });
}

export function useAddFromCatalog() {
  const client = useQueryClient();
  const invalidate = useInvalidateLibrary();
  return useMutation({
    mutationFn: (catalogId: number) => api.addFromCatalog(catalogId, usePrefs.getState().sources[catalogId]),
    onSuccess: (data, catalogId) => {
      client.setQueryData<CatalogLinkResponse>(keys.catalogLink(catalogId, usePrefs.getState().sources[catalogId]), { title: data.title });
      return invalidate();
    },
  });
}

export function useSample() {
  const client = useQueryClient();
  // Samples touch every personal list. The public catalogue is unaffected, so it is left alone.
  const refreshAll = () => client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'catalog' });
  const load = useMutation({ mutationFn: api.loadSample, onSuccess: refreshAll });
  const remove = useMutation({ mutationFn: api.removeSample, onSuccess: refreshAll });
  return { load, remove };
}
