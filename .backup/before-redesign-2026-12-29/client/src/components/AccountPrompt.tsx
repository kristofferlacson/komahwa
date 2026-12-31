import { useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router';
import { Popover } from '@base-ui/react/popover';
import { create } from 'zustand';
import { buttonClass } from './Button.tsx';

interface PromptState {
  open: boolean;
  /** The control that was pressed. The prompt opens beside it. */
  anchor: Element | null;
  closedAt: number;
  ask: (anchor: Element) => void;
  close: () => void;
}

/**
 * "This needs an account", said right where the visitor pressed. One prompt serves every Add
 * button in the app, so it lives in a store instead of beside each button.
 */
export const useAccountPrompt = create<PromptState>((set, get) => ({
  open: false,
  anchor: null,
  closedAt: 0,
  ask: (anchor) => {
    const state = get();
    // Pressing the same button again has just closed the prompt; that press should not reopen it.
    if (!state.open && state.anchor === anchor && Date.now() - state.closedAt < 250) return;
    set({ open: true, anchor });
  },
  // The anchor is kept, so the prompt stays in place while it fades out.
  close: () => set((state) => (state.open ? { open: false, closedAt: Date.now() } : state)),
}));

/** Rendered once, in the app shell. */
export function AccountPromptPopover() {
  const open = useAccountPrompt((state) => state.open);
  const anchor = useAccountPrompt((state) => state.anchor);
  const close = useAccountPrompt((state) => state.close);
  const location = useLocation();
  const from = location.pathname + location.search;

  // The pressed button can leave the page (the Home spotlight swaps titles). The prompt then holds
  // the last place it had instead of jumping to a corner.
  const position = useMemo(() => {
    if (!anchor) return null;
    let last = anchor.getBoundingClientRect();
    return {
      contextElement: anchor,
      getBoundingClientRect: () => {
        if (anchor.isConnected) last = anchor.getBoundingClientRect();
        return last;
      },
    };
  }, [anchor]);

  // Going anywhere else closes it.
  useEffect(() => close, [from, close]);

  // So does losing the button it points at.
  useEffect(() => {
    if (!open || !anchor) return;
    const observer = new MutationObserver(() => {
      if (!anchor.isConnected) close();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [open, anchor, close]);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <Popover.Portal>
        <Popover.Positioner anchor={position} side="bottom" align="start" sideOffset={10} collisionPadding={12} className="z-50 outline-none">
          <Popover.Popup
            finalFocus={() => (anchor instanceof HTMLElement && anchor.isConnected ? anchor : null)}
            className="menu-popup w-[min(21rem,calc(100vw-1.5rem))] rounded-panel border border-line bg-raised p-4 shadow-panel outline-none"
          >
            <Popover.Title className="text-md font-extrabold tracking-tight">Keeping a library needs an account</Popover.Title>
            <Popover.Description className="mt-1 text-base text-ink-2">It is free. Browsing stays open without one.</Popover.Description>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to="/sign-up" state={{ from }} className={buttonClass()}>
                Create account
              </Link>
              <Link to="/sign-in" state={{ from }} className={buttonClass({ variant: 'ghost' })}>
                Sign in
              </Link>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
