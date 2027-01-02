import type { TitleSummary } from '@shared/contract.ts';

/**
 * Who was here last, and what their library held then. It is kept in this browser, so that the next visit
 * opens on it and not on an empty page while the server is asked. What the server says takes over.
 */
interface Visit {
  user: { id: string; name: string };
  titles: TitleSummary[];
  /** When their session ends, as an ISO time. From then on whoever opens Komahwa here is a stranger to it. */
  until: string;
}

// Give it a new number when a TitleSummary changes, so that nothing is drawn from one of the old kind.
const KEY = 'panel:last-visit:1';

function read(): Visit | null {
  try {
    const visit = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Visit | null;
    return visit && Date.parse(visit.until) > Date.now() ? visit : null;
  } catch {
    return null;
  }
}

let visit = read();
export const lastVisit = () => visit;

export function keepVisit(now: Visit) {
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    // This browser has no room for it, or keeps nothing. Then the next visit waits for the server, as a first one does.
  }
}

export function forgetVisit() {
  visit = null;
  localStorage.removeItem(KEY);
}
