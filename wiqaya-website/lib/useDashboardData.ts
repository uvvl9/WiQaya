import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchDashboardData, subscribeToPostChanges, RealtimeStatus } from './queries';
import { DashboardData, TimeWindow } from '../types';

// Fallback polling interval when the realtime WebSocket is not live
const POLL_INTERVAL_MS = 30_000;

// ── useDashboardData ──────────────────────────────────────────────────────────
// Manages dashboard data: initial load, 30s polling fallback, realtime subscription,
// and a tab-visibility refresh so the data stays fresh when the user switches back.
// `window` switches the aggregation between a 7-day or 30-day period and triggers a refetch.
export function useDashboardData(window: TimeWindow = 'week') {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0); // incremented on each refresh to animate the status dot
  const [status, setStatus] = useState<RealtimeStatus>('connecting');
  const pendingRefresh = useRef<number | null>(null);
  const inFlight = useRef(false); // guard: skip if a fetch is already in progress
  // Capture the latest window in a ref so realtime/poll callbacks always read the current value
  const windowRef = useRef<TimeWindow>(window);
  windowRef.current = window;

  const load = useCallback(async (silent = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      if (!silent) setError(null);
      const d = await fetchDashboardData(windowRef.current);
      setData(d);
      if (silent) setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard');
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  // Debounce rapid realtime events into a single refresh after 600ms
  const scheduleRefresh = useCallback(() => {
    setPulse((p) => p + 1);
    if (pendingRefresh.current !== null) return;
    pendingRefresh.current = globalThis.setTimeout(() => {
      pendingRefresh.current = null;
      load(true);
    }, 600) as unknown as number;
  }, [load]);

  useEffect(() => {
    load();
    const unsubscribe = subscribeToPostChanges(scheduleRefresh, setStatus);

    const pollId = globalThis.setInterval(() => {
      setPulse((p) => p + 1);
      load(true);
    }, POLL_INTERVAL_MS);

    // Refresh data when the user returns to this browser tab
    const onVisible = () => {
      if (document.visibilityState === 'visible') load(true);
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      unsubscribe();
      globalThis.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVisible);
      if (pendingRefresh.current !== null) {
        globalThis.clearTimeout(pendingRefresh.current);
        pendingRefresh.current = null;
      }
    };
  }, [load, scheduleRefresh]);

  // Refetch with a visible loading state whenever the window switches between week / month
  const isFirstWindow = useRef(true);
  useEffect(() => {
    if (isFirstWindow.current) {
      isFirstWindow.current = false;
      return;
    }
    setLoading(true);
    load();
  }, [window, load]);

  const refresh = useCallback(() => {
    setPulse((p) => p + 1);
    return load(true);
  }, [load]);

  return { data, loading, error, refresh, pulse, status };
}
