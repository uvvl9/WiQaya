import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchDashboardData, subscribeToPostChanges, RealtimeStatus } from './queries';
import { DashboardData } from '../types';

// Fallback polling interval when the realtime WebSocket is not live
const POLL_INTERVAL_MS = 30_000;

// ── useDashboardData ──────────────────────────────────────────────────────────
// Manages dashboard data: initial load, 30s polling fallback, realtime subscription,
// and a tab-visibility refresh so the data stays fresh when the user switches back.
export function useDashboardData() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0); // incremented on each refresh to animate the status dot
  const [status, setStatus] = useState<RealtimeStatus>('connecting');
  const pendingRefresh = useRef<number | null>(null);
  const inFlight = useRef(false); // guard: skip if a fetch is already in progress

  const load = useCallback(async (silent = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      if (!silent) setError(null);
      const d = await fetchDashboardData();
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
    pendingRefresh.current = window.setTimeout(() => {
      pendingRefresh.current = null;
      load(true);
    }, 600);
  }, [load]);

  useEffect(() => {
    load();
    const unsubscribe = subscribeToPostChanges(scheduleRefresh, setStatus);

    const pollId = window.setInterval(() => {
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
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVisible);
      if (pendingRefresh.current !== null) {
        window.clearTimeout(pendingRefresh.current);
        pendingRefresh.current = null;
      }
    };
  }, [load, scheduleRefresh]);

  const refresh = useCallback(() => {
    setPulse((p) => p + 1);
    return load(true);
  }, [load]);

  return { data, loading, error, refresh, pulse, status };
}
