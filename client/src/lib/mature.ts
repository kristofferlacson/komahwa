import type { MatureLevel, Maturity } from '@shared/contract.ts';
import { useAccount } from './auth.ts';
import { useGuestMature, usePrefs } from './store.ts';

/** Whether a title this mature is shown to someone who chose to go this far. */
export const shows = (level: MatureLevel | undefined, maturity: Maturity) => maturity === 'general' || level === 'explicit' || level === maturity;

/**
 * How far past general titles whoever is using Komahwa chose to go, and the way to change it.
 * Everything asked of the catalogue carries the choice. It is never part of a page's address, so a
 * link that is passed on shows the next person only what they chose themselves.
 */
export function useMature() {
  const { user, pending } = useAccount();
  const choices = usePrefs((state) => state.mature);
  const setMature = usePrefs((state) => state.setMature);
  const guest = useGuestMature((state) => state.level);

  return {
    level: user ? choices[user.id] : pending ? undefined : guest,
    // While it is not known who is here, neither is their choice. That is only worth waiting for when somebody here made one.
    ready: !pending || user !== null || (!guest && !Object.values(choices).some(Boolean)),
    setLevel: (level: MatureLevel | undefined) => (user ? setMature(user.id, level) : useGuestMature.setState({ level })),
  };
}
