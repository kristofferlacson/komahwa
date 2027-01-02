import { useEffect, useRef } from 'react';
import { ApiError } from '@/lib/api.ts';
import type { TitleListResponse } from '@shared/contract.ts';
import { doneLeaving, useSession } from '@/lib/auth.ts';
import { keepVisit, lastVisit } from '@/lib/lastVisit.ts';
import { forgetAccountData, keys, queryClient } from '@/lib/queries.ts';

/**
 * Keeps what is cached in step with who is signed in. Mounted once by each top-level layout.
 *
 * - Once nobody is signed in, the account's data is dropped (the public catalogue stays).
 * - Should another account have taken over in another tab, the page starts afresh, without the last one's data.
 * - Whenever the page is put away, the library stays behind in the browser for the next visit to open on.
 * - A request refused with 401 means the session ended elsewhere (expired, or signed out in
 *   another tab). Checking the session again turns the screen into its signed-out state
 *   instead of leaving an error on it.
 */
export function useSessionBoundary() {
  const { data: session, isPending, refetch } = useSession();
  const signedOut = !isPending && !session;

  const last = useRef(lastVisit()?.user.id);
  useEffect(() => {
    if (signedOut) {
      forgetAccountData();
      doneLeaving();
      last.current = undefined;
    }
    if (!session) return;
    const { user } = session;
    if (last.current && last.current !== user.id) {
      forgetAccountData();
      location.reload();
      return;
    }
    last.current = user.id;
    const keep = () => {
      const library = queryClient.getQueryData<TitleListResponse>(keys.titles);
      if (document.visibilityState === 'hidden' && library) {
        keepVisit({ user: { id: user.id, name: user.name }, titles: library.titles, until: new Date(session.session.expiresAt).toISOString() });
      }
    };
    document.addEventListener('visibilitychange', keep);
    return () => document.removeEventListener('visibilitychange', keep);
  }, [signedOut, session]);

  const recheck = useRef(refetch);
  recheck.current = refetch;
  useEffect(() => {
    const onResult = (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) void recheck.current();
    };
    const stopQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onResult(event.action.error);
    });
    const stopMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onResult(event.action.error);
    });
    return () => {
      stopQueries();
      stopMutations();
    };
  }, []);

  return { session, isPending };
}
