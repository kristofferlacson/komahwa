import { keepPreviousData, QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BookmarkListResponse, CatalogLinkResponse, CatalogQuery, TitlePatch, TitleQuery, TitleResponse } from '@shared/contract.ts';
import { api, ApiError } from './api.ts';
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
  // Everything under 'catalog' is public and the same for every visitor.
  catalogHome: ['catalog', 'home'] as const,
  catalogTitles: (query: CatalogQuery) => ['catalog', 'titles', query] as const,
  catalogTitle: (id: number) => ['catalog', 'title', id] as const,
  catalogChapters: (id: number, source?: string) => ['catalog', 'chapters', id, source ?? null] as const,
  catalogChapter: (id: string, number: string, source?: string) => ['catalog', 'chapter', id, number, source ?? null] as const,
  /** The reader's own library title for a catalogue entry. Personal, so not under 'catalog'. */
  catalogLink: (catalogId: number, source?: string) => ['catalog-link', catalogId, source ?? null] as const,
};

const SHARED_KEYS = new Set<unknown>(['catalog']);

/**
 * Drops everything cached for the account, so the next person on this browser never sees it.
 * The public catalogue stays: it is the same for everyone. Call it once nobody is signed in;
 * by then the personal screens are gone or switched off, so nothing refetches.
 */
export function forgetAccountData() {
  queryClient.removeQueries({ predicate: (query) => !SHARED_KEYS.has(query.queryKey[0]) });
  queryClient.getMutationCache().clear();
}

/** The reader's own Home data. Off for visitors, who have none. */
export function useHome(enabled = true) {
  return useQuery({ queryKey: keys.home, queryFn: api.home, enabled });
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

export function useChapter(id: string) {
  // Nothing about a chapter changes while it is open, so it is only fetched again when the reader asks.
  return useQuery({ queryKey: keys.chapter(id), queryFn: () => api.chapter(id), staleTime: 0, refetchOnWindowFocus: false });
}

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

/** A chapter read straight from the catalogue, without an account. Fetched like `useChapter`, for the same reason. */
export function useCatalogChapter(catalogId: string, number: string, enabled: boolean) {
  const source = useSourcePick(Number(catalogId));
  return useQuery({
    queryKey: keys.catalogChapter(catalogId, number, source),
    queryFn: () => api.catalogChapter(catalogId, number, source),
    staleTime: 0,
    refetchOnWindowFocus: false,
    enabled,
  });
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

export function useCatalogHome() {
  return useQuery({ queryKey: keys.catalogHome, queryFn: api.catalogHome, staleTime: CATALOG_STALE });
}

/**
 * Titles for a name that is still being typed, for the suggestions under a search field. It asks
 * for the same first page Browse would, so going on to Browse costs the catalogue nothing more.
 * The last answer stays up while the next one is on its way, so the list does not blink.
 */
export function useCatalogSuggestions(q: string) {
  return useQuery({
    queryKey: ['catalog', 'suggest', q] as const,
    queryFn: () => api.catalogTitles({ q }),
    enabled: q.length >= 2,
    staleTime: CATALOG_STALE,
    placeholderData: keepPreviousData,
  });
}

/** One page at a time; "Show more" asks for the next. */
export function useCatalogTitles(query: CatalogQuery) {
  return useInfiniteQuery({
    queryKey: keys.catalogTitles(query),
    queryFn: ({ pageParam }) => api.catalogTitles({ ...query, page: String(pageParam) }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    staleTime: CATALOG_STALE,
    // Keep the last results on screen while a changed filter loads, so the grid does not blank.
    placeholderData: (previous) => previous,
  });
}

export function useCatalogTitle(id: number | null) {
  return useQuery({
    queryKey: keys.catalogTitle(id ?? 0),
    queryFn: () => api.catalogTitle(id as number),
    enabled: id !== null,
    staleTime: CATALOG_STALE,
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
  return useQuery({
    queryKey: keys.catalogChapters(id, source),
    queryFn: () => api.catalogChapters(id, source),
    staleTime: CATALOG_STALE,
    enabled,
    placeholderData: (previous, last) => (last?.queryKey[2] === id ? previous : undefined),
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
