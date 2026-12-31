import { createBrowserRouter, Link, Navigate, Outlet, useLocation } from 'react-router';
import { isLeaving, useAccount } from '@/lib/auth.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { buttonClass } from '@/components/Button.tsx';
import { EmptyState, Skeleton, Wordmark } from '@/components/States.tsx';
import { AppShell, Page } from './AppShell.tsx';
import { useSessionBoundary } from './session.ts';
import { Home } from '@/routes/Home.tsx';
import { SignIn, SignUp } from '@/routes/Auth.tsx';
import { NotFound } from '@/routes/NotFound.tsx';

/** Shown for the moment it takes to learn whether there is a session. */
function Booting() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading PANEL">
      <Wordmark className="text-2xl opacity-60" />
    </div>
  );
}

/** The reader takes the whole screen and shows private files, so it needs a session. */
function RequireAuth() {
  const { session, isPending } = useSessionBoundary();
  const location = useLocation();
  if (isPending) return <Booting />;
  if (!session) {
    // Someone whose session ran out comes back to this screen; someone who signed out starts fresh.
    const state = isLeaving() ? null : { from: location.pathname + location.search };
    return <Navigate to="/sign-in" replace state={state} />;
  }
  return <Outlet />;
}

/** Sign in and sign up are pointless with a session, so they go back to where the reader was. */
function GuestOnly() {
  const { session, isPending } = useSessionBoundary();
  const location = useLocation();
  if (isPending) return <Booting />;
  if (session) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/'} replace />;
  }
  return <Outlet />;
}

/**
 * The personal screens (library, import). A visitor is not sent away: the screen says what it is
 * for and offers the way in, with the rest of PANEL still one tap away in the navigation.
 */
function AccountGate() {
  const { signedIn, pending } = useAccount();
  if (pending) {
    return (
      <Page>
        <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-11 w-full max-w-xl" />
        </div>
      </Page>
    );
  }
  return signedIn ? <Outlet /> : <AccountPrompt />;
}

function AccountPrompt() {
  const location = useLocation();
  const importing = location.pathname.startsWith('/import');
  useDocumentTitle(importing ? 'Import' : 'Library');
  const state = { from: location.pathname + location.search };
  return (
    <Page>
      <EmptyState
        pageHeading
        title={importing ? 'Importing needs an account' : 'Your library needs an account'}
        actions={
          <>
            <Link to="/sign-up" state={state} className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Create account
            </Link>
            <Link to="/sign-in" state={state} className={buttonClass({ size: 'lg' })}>
              Sign in
            </Link>
          </>
        }
      >
        {importing ? (
          <p>The files you import are stored privately under your account, so only you can open them.</p>
        ) : (
          <p>A library keeps the titles you follow, the files you import, and your place in every chapter.</p>
        )}
        <p>
          An account is free. Browsing stays open without one:{' '}
          <Link to="/browse" className="font-semibold text-ink underline decoration-ink-off decoration-2 underline-offset-4 transition-colors duration-150 hover:decoration-ink">
            keep browsing
          </Link>
          .
        </p>
      </EmptyState>
    </Page>
  );
}

// Home and sign-in ship in the first download. The rest load when first visited;
// the screen you are on stays up until the next one is ready.
const browse = () => import('@/routes/Browse.tsx');
const catalogTitle = () => import('@/routes/CatalogTitle.tsx');
const library = () => import('@/routes/Library.tsx');
const titleForm = () => import('@/routes/TitleForm.tsx');
const importer = () => import('@/routes/Import.tsx');
const reader = () => import('@/routes/Read.tsx');

export const router = createBrowserRouter([
  {
    Component: GuestOnly,
    HydrateFallback: Booting,
    children: [
      { path: '/sign-in', Component: SignIn },
      { path: '/sign-up', Component: SignUp },
    ],
  },
  {
    Component: RequireAuth,
    HydrateFallback: Booting,
    // Reading takes the whole screen, so it sits outside the navigation shell.
    children: [{ path: '/read/:chapterId', lazy: async () => ({ Component: (await reader()).Read }) }],
  },
  {
    // Open to everyone: the catalogue needs no account.
    path: '/',
    Component: AppShell,
    HydrateFallback: Booting,
    children: [
      { index: true, Component: Home },
      { path: 'browse', lazy: async () => ({ Component: (await browse()).Browse }) },
      { path: 'title/:catalogId', lazy: async () => ({ Component: (await catalogTitle()).CatalogTitlePage }) },
      {
        Component: AccountGate,
        children: [
          { path: 'library', lazy: async () => ({ Component: (await library()).Library }) },
          { path: 'library/new', lazy: async () => ({ Component: (await titleForm()).TitleNew }) },
          { path: 'library/:titleId/edit', lazy: async () => ({ Component: (await titleForm()).TitleEdit }) },
          { path: 'titles/:titleId/read', lazy: async () => ({ Component: (await reader()).ReadTitle }) },
          { path: 'import', lazy: async () => ({ Component: (await importer()).Import }) },
        ],
      },
      { path: '*', Component: NotFound },
    ],
  },
]);
