import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import { toast } from 'sonner';
import { create } from 'zustand';
import type { MatureLevel } from '@shared/contract.ts';
import { useAccount } from '@/lib/auth.ts';
import { MATURITY_LABEL } from '@/lib/format.ts';
import { useMature } from '@/lib/mature.ts';
import { Segmented } from './Field.tsx';
import { ConfirmDialog } from './Overlays.tsx';

type Choice = MatureLevel | 'hidden';

const CHOICES: { value: Choice; label: string; hint: string; done: string }[] = [
  { value: 'hidden', label: 'Hidden', hint: 'Only a search by name finds them, and opening one asks your age.', done: 'Mature series are off Home and Browse.' },
  { value: 'suggestive', label: 'Suggestive', hint: 'Adds series with nudity and innuendo, but no explicit sex.', done: 'Suggestive series are shown.' },
  { value: 'explicit', label: '18+', hint: 'Adds series with explicit sex too.', done: 'Mature series are shown.' },
];

/** The dialog is opened from several places, so it is rendered once and its state lives here. `from` is the choice in force when it opened. */
const useDialog = create<{ open: boolean; from: Choice; choice: Choice }>(() => ({ open: false, from: 'hidden', choice: 'hidden' }));

/** Opens the setting for mature series. */
export function useAskMature() {
  const { level = 'hidden' } = useMature();
  return () => useDialog.setState({ open: true, from: level, choice: level });
}

/** The setting for mature series. Turning them on takes saying that you are 18 or older. Rendered once, in the app shell. */
export function MatureDialog() {
  const { open, from, choice } = useDialog();
  const { signedIn } = useAccount();
  const { setLevel } = useMature();
  const picked = CHOICES.find((option) => option.value === choice) ?? CHOICES[0]!;
  const close = () => useDialog.setState({ open: false });
  const choices = useRef<HTMLDivElement>(null);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Mature series"
      initialFocus={() => choices.current?.querySelector<HTMLElement>('[aria-checked=true]')}
      confirmLabel={from === 'hidden' && choice !== 'hidden' ? 'I am 18 or older' : 'Save'}
      onConfirm={() => {
        setLevel(choice === 'hidden' ? undefined : choice);
        close();
        toast(picked.done);
      }}
    >
      <div ref={choices} className="space-y-2 pt-2">
        <Segmented label="On Home and in Browse" value={choice} options={CHOICES} onChange={(next) => useDialog.setState({ choice: next })} />
        {/* Two lines tall whatever it says, so the buttons under it hold still. */}
        <p aria-live="polite" className="min-h-[2lh] text-base leading-relaxed">
          {picked.hint}
        </p>
      </div>
      <p className="text-sm text-ink-3">{signedIn ? 'This is for your account, in this browser. Your library stays as it is.' : 'This lasts until you close the tab.'}</p>
    </ConfirmDialog>
  );
}

interface Question {
  open: boolean;
  /** How mature the series is that waits for the answer. */
  level: MatureLevel;
  name?: string;
  /** Where yes leads. Left out when the series' own page is already open, waiting under the question. */
  to?: string;
}

/** Kept as it was asked while the dialog fades out. */
const useQuestion = create<Question>(() => ({ open: false, level: 'explicit' }));
const closeQuestion = () => useQuestion.setState({ open: false });

/** Asks the reader's age before a mature series opens. */
export const askAge = (question: Omit<Question, 'open'>) => useQuestion.setState({ ...question, open: true }, true);

/**
 * "Are you 18 or older?", asked over the page the reader is on. Yes opens the series and turns the
 * setting on as far as that takes. No leaves them where they were. Rendered once, in the app shell.
 */
export function AgeDialog() {
  const { open, level, name, to } = useQuestion();
  const { signedIn } = useAccount();
  const { level: chosen, setLevel } = useMature();
  const navigate = useNavigate();
  const cameByLink = useNavigationType() === 'PUSH';
  const { key } = useLocation();
  // Yes changes the choice, and the words must hold still while the dialog leaves.
  const [before, setBefore] = useState(chosen);
  if (open && before !== chosen) setBefore(chosen);

  // Going anywhere else closes it.
  useEffect(() => closeQuestion, [key]);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (next) return;
        closeQuestion();
        // The series' own page has nothing to show without a yes, so it is left.
        if (!to) void (cameByLink ? navigate(-1) : navigate('/browse', { replace: true }));
      }}
      title={`${name ? `"${name}"` : 'This series'} is marked ${MATURITY_LABEL[level]}`}
      confirmLabel={before ? 'Open it' : 'I am 18 or older'}
      onConfirm={() => {
        closeQuestion();
        setLevel(level);
        if (to) void navigate(to);
      }}
    >
      <p className="text-pretty">
        {level === 'explicit' ? 'It has explicit scenes.' : 'It has nudity or innuendo.'} {before ? 'So far, only suggestive series are shown.' : 'Are you 18 or older?'}
      </p>
      <p className="text-sm text-ink-3">Opening it also shows series like it on Home and in Browse, {signedIn ? 'for your account in this browser' : 'until you close the tab'}.</p>
    </ConfirmDialog>
  );
}

/** Says what lists do with mature series, with the way to change it. `onAsk` runs first, for a panel that has to make room. */
export function MatureNote({ onAsk }: { onAsk?: () => void }) {
  const { level } = useMature();
  const ask = useAskMature();
  return (
    <p className="text-sm text-ink-3">
      {level === 'explicit'
        ? 'Mature series are shown when their cast is known to be adult.'
        : `${level ? `Series marked ${MATURITY_LABEL.explicit}` : 'Mature series'} are left out of lists. A search by name finds them.`}{' '}
      <button
        type="button"
        aria-label="Change what is shown of mature series"
        onClick={() => {
          onAsk?.();
          ask();
        }}
        // Tall enough for a thumb, without pushing the lines of the sentence apart.
        className="-my-3 rounded-sm py-3 font-semibold text-ink-2 underline decoration-ink-off underline-offset-4 transition-colors duration-150 hover:text-ink"
      >
        Change
      </button>
    </p>
  );
}
