import { useSyncExternalStore } from 'react';
import { createAuthClient } from 'better-auth/react';
import { lastVisit } from './lastVisit.ts';
import { useGuestMature } from './store.ts';

/** Talks to Better Auth at /api/auth on the current origin (the dev server proxies /api). */
export const authClient = createAuthClient();

export const { useSession } = authClient;

// True from the press of "Sign out" until the session is confirmed gone. Screens read it through
// useAccount, so the account counts as gone at once and nothing asks for personal data that the
// server is about to refuse. The reader's route guard reads it too: signing in after a deliberate
// sign-out opens Home, not the screen the last person was on.
let leaving = false;
const leavingListeners = new Set<() => void>();
function setLeaving(value: boolean) {
  if (leaving === value) return;
  leaving = value;
  for (const listener of leavingListeners) listener();
}
function subscribeToLeaving(listener: () => void) {
  leavingListeners.add(listener);
  return () => {
    leavingListeners.delete(listener);
  };
}
export const isLeaving = () => leaving;
export const doneLeaving = () => setLeaving(false);

/** Ends the session. If it fails, the account is treated as signed in again. */
export async function signOut(): Promise<boolean> {
  setLeaving(true);
  const { error } = await authClient.signOut();
  if (error) setLeaving(false);
  // Whoever is here next starts without mature titles, even if they were on in this tab before signing in.
  else useGuestMature.setState({ level: undefined });
  return !error;
}

/** Better Auth returns errors as data, not exceptions. This turns one into a readable sentence. */
export function authErrorMessage(error: { message?: string; status?: number; code?: string } | null | undefined): string {
  if (!error) return 'Something went wrong. Try again.';
  if (error.code === 'INVALID_EMAIL_OR_PASSWORD') return 'That email and password do not match an account. Check both and try again.';
  if (error.code === 'USER_ALREADY_EXISTS' || error.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
    return 'An account with that email already exists. Sign in instead.';
  }
  if (error.code === 'PASSWORD_TOO_SHORT') return 'Use a password with at least 8 characters.';
  if (error.code === 'INVALID_EMAIL') return 'Enter a valid email address, like name@example.com.';
  if (error.status === 0 || error.status === undefined) return 'Komahwa could not reach the server. Check your connection and try again.';
  if (error.status === 429) return 'Too many attempts. Wait a minute, then try again.';
  return error.message ?? 'Something went wrong. Try again.';
}

/**
 * Who is using Komahwa right now. Browsing needs no account, so most screens only ask
 * `signedIn` to decide whether to show the personal parts. While their session is being looked up
 * (`pending`), that is whoever was here last, if their session should still be good.
 */
export function useAccount() {
  const { data: session, isPending, refetch } = useSession();
  const leavingNow = useSyncExternalStore(subscribeToLeaving, isLeaving, () => false);
  const user = leavingNow ? null : (session?.user ?? (isPending ? lastVisit()?.user : null) ?? null);
  return { user, signedIn: user !== null, pending: isPending, refetch };
}
