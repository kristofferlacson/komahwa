import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/** True while the media query matches. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** The value, but only after it has stopped changing for `delay` ms. */
export function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/** How far down each page was left, by its entry in the browser's history. */
const places = new Map<string, number>();

/**
 * Opens a page at its top, and on the way back or forward where it was left. Browsers do only the
 * second, and some do it before the page is there to be scrolled. An address that changes within a
 * page (a filter, a title opened beside the list) leaves the page where it is.
 */
export function usePlaceOnPage() {
  const { key, pathname } = useLocation();
  const returning = useNavigationType() === 'POP';
  useLayoutEffect(() => {
    const place = returning ? places.get(key) : 0;
    if (place !== undefined) window.scrollTo(0, place);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  useLayoutEffect(() => {
    const keep = () => places.set(key, window.scrollY);
    window.addEventListener('scroll', keep, { passive: true });
    return () => window.removeEventListener('scroll', keep);
  }, [key]);
}

/** Sets the browser tab title for the current screen. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Komahwa` : 'Komahwa';
  }, [title]);
}
