import type { ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Compass, House, Images, LibraryBig, LogIn, LogOut, PanelLeftClose, PanelLeftOpen, Trash2, Upload, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { signOut as endSession, useAccount } from '@/lib/auth.ts';
import { errorMessage } from '@/lib/api.ts';
import { cn } from '@/lib/cn.ts';
import { useSample, useTitles } from '@/lib/queries.ts';
import { usePrefs } from '@/lib/store.ts';
import { AccountPromptPopover } from '@/components/AccountPrompt.tsx';
import { IconButton } from '@/components/Button.tsx';
import { ActionMenu, type MenuAction } from '@/components/Overlays.tsx';
import { Wordmark } from '@/components/States.tsx';
import { useSessionBoundary } from './session.ts';

// Only sections that work are listed. Each later phase adds its own entries here.
// Home and Browse are open to everyone; Library and Import explain themselves to a visitor.
const NAV = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/browse', label: 'Browse', icon: Compass, end: false },
  { to: '/library', label: 'Library', icon: LibraryBig, end: false },
  { to: '/import', label: 'Import', icon: Upload, end: false },
] as const;

function useAccountActions(signedIn: boolean): MenuAction[] {
  const navigate = useNavigate();
  const sample = useSample();
  const all = useTitles({}, signedIn);
  const hasSample = all.data?.titles.some((title) => title.isSample) ?? false;

  const loadSample = () => {
    const pending = sample.load.mutateAsync();
    toast.promise(pending, {
      loading: 'Creating sample titles. This takes a few seconds.',
      success: 'Sample titles are in your library.',
      error: (error) => errorMessage(error),
    });
  };
  const removeSample = () => {
    const pending = sample.remove.mutateAsync();
    toast.promise(pending, {
      loading: 'Removing sample titles.',
      success: 'Sample titles removed.',
      error: (error) => errorMessage(error),
    });
  };
  const signOut = async () => {
    // Home is open to everyone. Going there in the same breath as signing out means no personal
    // screen is left on show, and none of them asks the server for anything on the way out.
    const ended = endSession();
    void navigate('/');
    if (!(await ended)) toast.error('Signing out did not work. Try again.');
  };

  return [
    hasSample
      ? { label: 'Remove sample titles', icon: <Trash2 className="size-4" />, onSelect: removeSample, disabled: sample.remove.isPending }
      : { label: 'Load sample titles', icon: <Images className="size-4" />, onSelect: loadSample, disabled: sample.load.isPending },
    { label: 'Sign out', icon: <LogOut className="size-4" />, onSelect: signOut },
  ];
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-base font-extrabold text-ink uppercase">
      {name.trim().charAt(0) || '?'}
    </span>
  );
}

/** Where a visitor goes to sign in, and where they come back to afterwards. */
function useSignInLink() {
  const location = useLocation();
  return { to: '/sign-in', state: { from: location.pathname + location.search } };
}

function SideNav({ expanded }: { expanded: boolean }) {
  const { user, signedIn, pending } = useAccount();
  const toggleNav = usePrefs((state) => state.toggleNav);
  const actions = useAccountActions(signedIn);
  const signIn = useSignInLink();
  // Below 1024px the rail is always compact; `wide` classes only apply from lg up.
  const wide = (yes: string, no = '') => (expanded ? yes : no);

  return (
    <aside className={cn('fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-line-soft bg-layer md:flex', wide('lg:w-[232px]'))}>
      <div className={cn('flex h-16 shrink-0 items-center justify-center', wide('lg:justify-between lg:pr-3 lg:pl-5'))}>
        <Link to="/" aria-label="PANEL home" className="rounded-md">
          <Wordmark className={cn('hidden text-xl', wide('lg:inline'))} />
          {/* The compact rail is too narrow for the full name, so it carries the initial. */}
          <span aria-hidden="true" className={cn('text-xl font-extrabold tracking-[-0.04em]', wide('lg:hidden'))}>
            P
          </span>
        </Link>
        <IconButton label="Collapse navigation" onClick={toggleNav} className={cn('hidden', wide('lg:grid'))}>
          <PanelLeftClose className="size-5" />
        </IconButton>
      </div>

      <nav aria-label="Main" className="flex-1 px-3 pt-2">
        <ul className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                title={label}
                className={({ isActive }) =>
                  cn(
                    'pressable flex h-11 items-center justify-center gap-3 rounded-control text-base font-bold',
                    wide('lg:justify-start lg:px-3'),
                    isActive ? 'bg-raised text-ink' : 'text-ink-2 hover:bg-raised/60 hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon aria-hidden="true" className={cn('size-5 shrink-0', isActive && 'text-accent')} />
                    <span className={cn('sr-only', wide('lg:not-sr-only'))}>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col items-center gap-2 p-3">
        {!expanded && (
          <IconButton label="Expand navigation" onClick={toggleNav} className="hidden lg:grid">
            <PanelLeftOpen className="size-5" />
          </IconButton>
        )}
        {!pending && !user && (
          <Link
            {...signIn}
            title="Sign in"
            className={cn(
              'pressable flex h-11 w-full items-center justify-center gap-3 rounded-control text-base font-bold text-ink-2 hover:bg-raised hover:text-ink',
              wide('lg:justify-start lg:px-3'),
            )}
          >
            <LogIn aria-hidden="true" className="size-5 shrink-0" />
            <span className={cn('sr-only', wide('lg:not-sr-only'))}>Sign in</span>
          </Link>
        )}
        {user && (
          <ActionMenu
            side="top"
            align="start"
            actions={actions}
            trigger={
              <button
                type="button"
                aria-label={`Account menu for ${user.name}`}
                className={cn(
                  'pressable flex w-full items-center justify-center gap-3 rounded-control p-1.5 text-left hover:bg-raised',
                  wide('lg:justify-start'),
                )}
              >
                <Avatar name={user.name} />
                <span className={cn('hidden min-w-0 flex-col', wide('lg:flex'))}>
                  <span className="truncate text-base font-bold text-ink">{user.name}</span>
                  <span className="truncate text-sm text-ink-3">{user.email}</span>
                </span>
              </button>
            }
          />
        )}
      </div>
    </aside>
  );
}

function BottomNav() {
  const { signedIn, pending } = useAccount();
  const actions = useAccountActions(signedIn);
  const signIn = useSignInLink();
  const item = 'pressable flex h-full flex-col items-center justify-center gap-1 text-xs font-bold';
  return (
    <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line-soft bg-layer md:hidden">
      <ul className="grid h-16 grid-cols-5">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => cn(item, isActive ? 'text-ink' : 'text-ink-2')}>
              {({ isActive }) => (
                <>
                  <Icon aria-hidden="true" className={cn('size-5', isActive && 'text-accent')} />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
        <li>
          {signedIn ? (
            <ActionMenu
              side="top"
              align="end"
              actions={actions}
              trigger={
                <button type="button" className={cn(item, 'w-full text-ink-2')}>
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
  const collapsed = usePrefs((state) => state.navCollapsed);
  const expanded = !collapsed;
  return (
    <div className={cn('min-h-dvh md:pl-[72px]', expanded && 'lg:pl-[232px]')}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:border focus:border-line focus:bg-raised focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
      >
        Skip to content
      </a>
      <SideNav expanded={expanded} />
      {/* Focusable so the skip link lands keyboard focus here, not just the scroll position. */}
      <main id="main" tabIndex={-1} className="pb-[calc(4rem+env(safe-area-inset-bottom,0px))] outline-none md:pb-0">
        <Outlet />
      </main>
      <BottomNav />
      <AccountPromptPopover />
    </div>
  );
}

interface PageProps {
  children: ReactNode;
  className?: string;
  /** Limits the content to a short column for forms. */
  narrow?: boolean;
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
