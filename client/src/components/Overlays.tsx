import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Drawer } from '@base-ui/react/drawer';
import { Menu } from '@base-ui/react/menu';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn.ts';
import { useMediaQuery } from '@/lib/hooks.ts';
import { Button, IconButton } from './Button.tsx';

export interface MenuAction {
  label: string;
  onSelect: () => void;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
}

interface ActionMenuProps {
  /** The element that opens the menu. It receives the trigger props. */
  trigger: ReactElement<Record<string, unknown>>;
  actions: MenuAction[];
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
}

export function ActionMenu({ trigger, actions, side = 'bottom', align = 'end' }: ActionMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger render={trigger} />
      <Menu.Portal>
        <Menu.Positioner side={side} align={align} sideOffset={8} className="z-50 outline-none">
          <Menu.Popup className="menu-popup min-w-52 rounded-panel border border-line bg-raised p-1.5 shadow-panel outline-none">
            {actions.map((action) => (
              <Menu.Item
                key={action.label}
                disabled={action.disabled}
                onClick={action.onSelect}
                className={cn(
                  'flex h-10 cursor-default items-center gap-2.5 rounded-[10px] px-2.5 text-base font-semibold outline-none select-none',
                  'data-disabled:opacity-45 data-highlighted:bg-raised-hover',
                  action.danger ? 'text-danger' : 'text-ink',
                )}
              >
                {action.icon && <span className="grid size-4 place-items-center text-current opacity-80">{action.icon}</span>}
                {action.label}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  loading?: boolean;
  danger?: boolean;
  /** Where the keyboard starts. Left out, it is the first control. */
  initialFocus?: ComponentProps<typeof AlertDialog.Popup>['initialFocus'];
}

/** Asks before something that cannot be undone, or that takes the reader's word for something. The confirm button names the action. */
export function ConfirmDialog({ open, onOpenChange, title, children, confirmLabel, onConfirm, loading = false, danger = false, initialFocus }: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="scrim fixed inset-0 z-50 bg-black/70" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center p-4">
          <AlertDialog.Popup initialFocus={initialFocus} className="dialog-popup w-full max-w-md rounded-panel border border-line bg-layer p-6 shadow-panel outline-none">
            <AlertDialog.Title className="text-lg font-title">{title}</AlertDialog.Title>
            <AlertDialog.Description render={<div />} className="mt-2 space-y-2 text-md leading-relaxed text-ink-2">
              {children}
            </AlertDialog.Description>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <AlertDialog.Close render={<Button variant="ghost">Cancel</Button>} />
              <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

interface InspectorDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Names the panel for screen readers. */
  title: string;
  children: ReactNode;
  /** Where the keyboard goes once it is closed. Left out, it is back to where it was. */
  finalFocus?: ComponentProps<typeof Drawer.Popup>['finalFocus'];
}

/**
 * The inspector when there is no room to keep it beside the work:
 * a swipe-down sheet on phones, a swipe-right side panel on tablets and small laptops.
 */
export function InspectorDrawer({ open, onOpenChange, title, children, finalFocus }: InspectorDrawerProps) {
  const wide = useMediaQuery('(min-width: 48rem)');
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection={wide ? 'right' : 'down'}>
      <Drawer.Portal>
        <Drawer.Backdrop className="scrim fixed inset-0 z-40 bg-black/70" />
        <Drawer.Viewport className="fixed inset-0 z-40 flex items-end justify-end md:items-stretch">
          <Drawer.Popup
            finalFocus={finalFocus}
            className={cn(
              'inspector-popup relative flex w-full flex-col bg-layer shadow-panel outline-none',
              'max-h-[92dvh] rounded-t-sheet border-t border-line',
              'md:h-full md:max-h-none md:w-[26rem] md:rounded-none md:border-t-0 md:border-l',
            )}
          >
            <div aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line md:hidden" />
            <Drawer.Title className="sr-only">{title}</Drawer.Title>
            <Drawer.Close
              render={
                <IconButton label={`Close ${title.toLowerCase()}`} className="absolute top-2 right-2 z-10 bg-layer/90">
                  <X className="size-5" />
                </IconButton>
              }
            />
            <Drawer.Content className="safe-bottom min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
