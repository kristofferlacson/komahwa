import { Fragment } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { BookMarked, Compass, Eye, EyeOff, House, Images, LibraryBig, LogIn, LogOut, Search, Trash2, UserRound } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { toast } from 'sonner';
import { signOut as endSession, useAccount } from '@/lib/auth.ts';
import { cn } from '@/lib/cn.ts';
import { usePlaceOnPage } from '@/lib/hooks.ts';
import { useMature } from '@/lib/mature.ts';
import { useCatalogHome } from '@/lib/queries.ts';
import { useSampleTitles } from '@/lib/sample.ts';
import { openLibraryDrawer } from '@/lib/store.ts';
import { AccountPromptPopover } from '@/components/AccountPrompt.tsx';
import { buttonClass } from '@/components/Button.tsx';
import { SearchBox, Wall } from '@/components/Catalog.tsx';
import { LibraryDrawer } from '@/components/LibraryDrawer.tsx';
import { AgeDialog, MatureDialog, useAskMature } from '@/components/MatureDialog.tsx';
import { ActionMenu, type MenuAction } from '@/components/Overlays.tsx';
import { EmptyState, Wordmark } from '@/components/States.tsx';
import { useSessionBoundary } from './session.ts';

// Only sections that work are listed. Each later phase adds its own entries here.
// Home and Browse are open to everyone; Library explains itself to a visitor.
const NAV = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/browse', label: 'Browse', icon: Compass, end: false },
  { to: '/library', label: 'Library', icon: LibraryBig, end: false },
] as const;

function useAccountActions(): MenuAction[] {
  const navigate = useNavigate();
  const sample = useSampleTitles();
  const { level } = useMature();
  const askMature = useAskMature();
  const signOut = async () => {
    // Home is open to everyone. Going there in the same breath as signing out means no personal
    // screen is left on show, and none of them asks the server for anything on the way out.
    const ended = endSession();
    void navigate('/');
    if (!(await ended)) toast.error('Signing out did not work. Try again.');
  };

  return [
    { label: 'Mature series', icon: level ? <Eye className="size-4" /> : <EyeOff className="size-4" />, onSelect: () => askMature() },
    sample.hasSample
      ? { label: 'Remove sample titles', icon: <Trash2 className="size-4" />, onSelect: sample.remove, disabled: sample.removing }
      : { label: 'Load sample titles', icon: <Images className="size-4" />, onSelect: sample.load, disabled: sample.loading },
    { label: 'Sign out', icon: <LogOut className="size-4" />, onSelect: signOut },
  ];
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-base font-title text-ink uppercase">
      {name.trim().charAt(0) || '?'}
    </span>
  );
}

/** Where a visitor goes to sign in, and where they come back to afterwards. */
function useSignInLink() {
  const location = useLocation();
  return { to: '/sign-in', state: { from: location.pathname + location.search } };
}

/**
 * The mark behind the current section. It is one shared element per bar, so it slides from the
 * old section to the new one instead of blinking between them.
 */
function ActivePill({ id }: { id: string }) {
  return <motion.span layoutId={id} aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-white/10" transition={{ type: 'spring', duration: 0.35, bounce: 0.12 }} />;
}

/**
 * Navigation from 768px up: one bar floating at the top with the name, the sections, the
 * catalogue search, the library drawer, and the account. Phones get the bar at the bottom instead.
 */
function TopBar() {
  const { user, pending } = useAccount();
  const actions = useAccountActions();
  const signIn = useSignInLink();
  // Browse has its own search field, wired to its filters.
  const { pathname } = useLocation();
  const onBrowse = pathname === '/browse';

  return (
    // The strip around the bar lets presses through to the page under it.
    <header className="pointer-events-none sticky top-0 z-30 hidden h-[4.25rem] px-4 pt-3 md:block lg:px-8">
      <div className="navbar pointer-events-auto mx-auto grid h-14 w-full max-w-[86rem] grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-full pr-2 pl-6">
        <Link to="/" aria-label="Komahwa home" className="justify-self-start rounded-md">
          <Wordmark className="text-xl" />
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-1">
            {NAV.map(({ to, label, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn('pressable relative isolate flex h-10 items-center rounded-full px-4 text-base font-semibold', isActive ? 'text-ink' : 'text-ink-2 hover:text-ink')
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <ActivePill id="top-nav" />}
                      {label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 items-center gap-2 justify-self-end">
          {/* A new one on every page, so a name that has led somewhere does not stay in the field. */}
          {!onBrowse && <SearchBox key={pathname} className="hidden w-64 lg:block" />}
          {/* A narrow bar has no room for the field, so it offers the way to the page that has one. */}
          {!onBrowse && (
            <Link to="/browse" aria-label="Search the catalogue" title="Search the catalogue" className="pressable grid size-10 place-items-center rounded-full text-ink-2 hover:bg-white/10 hover:text-ink lg:hidden">
              <Search aria-hidden="true" className="size-5" />
            </Link>
          )}
          <button
            type="button"
            aria-haspopup="dialog"
            title="Continue reading"
            onClick={() => openLibraryDrawer()}
            className="pressable flex h-10 items-center gap-2 rounded-full px-2.5 text-base font-semibold whitespace-nowrap text-ink-2 hover:bg-white/10 hover:text-ink xl:pr-4 xl:pl-3"
          >
            <BookMarked aria-hidden="true" className="size-5" />
            <span className="sr-only xl:not-sr-only">Continue</span>
          </button>
          {user ? (
            <ActionMenu
              actions={actions}
              trigger={
                <button type="button" aria-label={`Account menu for ${user.name}`} className="pressable rounded-full">
                  <Avatar name={user.name} />
                </button>
              }
            />
          ) : (
            // Kept in place while the session is being checked, so the bar does not jump.
            <Link {...signIn} aria-hidden={pending || undefined} tabIndex={pending ? -1 : undefined} className={cn(buttonClass(), pending && 'invisible')}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const { signedIn, pending } = useAccount();
  const actions = useAccountActions();
  const signIn = useSignInLink();
  const item = 'pressable relative isolate flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold select-none';
  return (
    // Floats above the page's foot, clear of the home indicator on phones that have one.
    <nav aria-label="Main" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] z-30 md:hidden">
      <ul className="navbar mx-auto grid h-16 max-w-md grid-cols-5 rounded-full p-1.5">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <Fragment key={to}>
            {/* In the middle, where the thumb is: the way back into what they were reading. */}
            {to === '/library' && (
              <li>
                <button type="button" aria-haspopup="dialog" onClick={() => openLibraryDrawer()} className={cn(item, 'text-ink-2')}>
                  <BookMarked aria-hidden="true" className="size-5" />
                  Continue
                </button>
              </li>
            )}
            <li>
              <NavLink to={to} end={end} className={({ isActive }) => cn(item, isActive ? 'text-ink' : 'text-ink-2')}>
                {({ isActive }) => (
                  <>
                    {isActive && <ActivePill id="bottom-nav" />}
                    <Icon aria-hidden="true" className={cn('size-5', isActive && 'text-accent')} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          </Fragment>
        ))}
        <li>
          {signedIn ? (
            <ActionMenu
              side="top"
              align="end"
              actions={actions}
              trigger={
                <button type="button" className={cn(item, 'text-ink-2')}>
                  <UserRound aria-hidden="true" className="size-5" />
                  Account
                </button>
              }
            />
          ) : (
            // Kept in place while the session is being checked, so the row does not jump.
            <Link {...signIn} aria-hidden={pending || undefined} tabIndex={pending ? -1 : undefined} className={cn(item, 'text-ink-2', pending && 'invisible')}>
              <LogIn aria-hidden="true" className="size-5" />
              Sign in
            </Link>
          )}
        </li>
      </ul>
    </nav>
  );
}

export function AppShell() {
  useSessionBoundary();
  usePlaceOnPage();
  return (
    // Someone who asked their device for less motion gets the bar's mark without the slide.
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:border focus:border-line focus:bg-raised focus:px-4 focus:py-2 focus:font-semibold focus:text-ink"
        >
          Skip to content
        </a>
        <TopBar />
        {/* Focusable so the skip link lands keyboard focus here, not just the scroll position. */}
        <main id="main" tabIndex={-1} className="pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] outline-none md:pb-0">
          <Outlet />
        </main>
        <BottomNav />
        <LibraryDrawer />
        <AccountPromptPopover />
        <MatureDialog />
        <AgeDialog />
      </div>
    </MotionConfig>
  );
}

interface PageProps {
  children: ReactNode;
  className?: string;
  /** Limits the content to a short column for forms. */
  narrow?: boolean;
}

/**
 * A message that is all a screen shows: a page that does not exist, a library with no account
 * behind it. It is set like Home's hero, with the catalogue's covers as its picture, so it reads
 * as a page of Komahwa and not as a fault.
 */
export function PageMessage(props: Omit<ComponentProps<typeof EmptyState>, 'pageHeading'>) {
  const catalog = useCatalogHome();
  return (
    <div className="relative isolate flex min-h-[34rem] flex-col justify-end md:-mt-[4.25rem] xl:min-h-[min(42rem,88svh)] xl:justify-center xl:pt-[4.25rem]">
      <div aria-hidden="true" className="art [--art-band:52%] [--art-clear:20%]">
        {catalog.data && <Wall data={catalog.data} />}
      </div>
      <Page>
        <EmptyState pageHeading {...props} />
      </Page>
    </div>
  );
}

/** The standard content column: one set of side margins for every screen. */
export function Page({ children, className, narrow = false }: PageProps) {
  return (
    <div className={cn('mx-auto w-full max-w-[88rem] px-4 py-6 sm:px-6 lg:px-10 lg:py-9', className)}>
      {/* Forms read better in a short column. It keeps the page's left margin instead of centring. */}
      {narrow ? <div className="max-w-2xl">{children}</div> : children}
    </div>
  );
}
