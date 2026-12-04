import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsomorphicLayoutEffect } from '@/lib/useHydrated';

/**
 * Immediate feedback for client-side navigations (PERF-05, INP).
 *
 * The router renders route changes as React transitions (`future.v7_startTransition` in `AppRouter`): the new page
 * is rendered in interruptible slices instead of one 150-400 ms block on mobile, so the click is answered by the
 * next frame and the page stays responsive. This bar is that next frame's visible answer: `history.pushState` has
 * already updated `window.location` when the click finishes bubbling, while the router's committed location is still
 * the old one until the transition commits. The difference means "navigation pending".
 *
 * The listener is a plain document listener: its state update is a discrete (urgent) update that React flushes
 * before the transition render, so the bar paints within the same interaction. Renders nothing on the server and on
 * the first client render (identical hydration). Self-contained on purpose: only this component re-renders when the
 * flag toggles, never the header or the page.
 */
function useNavigationPending(): boolean {
  const location = useLocation();
  const committed = location.pathname + location.search + location.hash;
  const committedRef = useRef(committed);
  const [pending, setPending] = useState(false);

  useIsomorphicLayoutEffect(() => {
    committedRef.current = committed;
    setPending(false);
  }, [committed]);

  useEffect(() => {
    const check = () => {
      const { pathname, search, hash } = window.location;
      if (pathname + search + hash !== committedRef.current) setPending(true);
    };
    // Bubble phase on `document`: runs after React's root listener, i.e. after the router called `pushState`.
    document.addEventListener('click', check);
    window.addEventListener('popstate', check);
    return () => {
      document.removeEventListener('click', check);
      window.removeEventListener('popstate', check);
    };
  }, []);

  return pending;
}

export function NavigationProgress() {
  const pending = useNavigationPending();
  if (!pending) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 overflow-hidden">
      <div className="h-full w-1/3 bg-chakra-500 animate-navProgress" />
    </div>
  );
}
