import { useEffect, useRef } from 'react';
import { ApiError } from '@/lib/api.ts';
import { doneLeaving, useSession } from '@/lib/auth.ts';
import { forgetAccountData, queryClient } from '@/lib/queries.ts';

/**
 * Keeps what is cached in step with who is signed in. Mounted once by each top-level layout.
 *
 * - Once nobody is signed in, the account's data is dropped (the public catalogue stays).
 * - A request refused with 401 means the session ended elsewhere (expired, or signed out in
 *   another tab). Checking the session again turns the screen into its signed-out state
 *   instead of leaving an error on it.
 */
export function useSessionBoundary() {
  const { data: session, isPending, refetch } = useSession();
  const signedOut = !isPending && !session;

  useEffect(() => {
    if (!signedOut) return;
    forgetAccountData();
    doneLeaving();
  }, [signedOut]);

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
