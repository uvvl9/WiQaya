import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchDashboardRaw,
  aggregateDashboardData,
  subscribeToPostChanges,
  RealtimeStatus,
  DashboardRawInput,
} from './queries';
import { ContentType, DashboardData, TimeWindow } from '../types';

export type { RealtimeStatus, DashboardRawInput };

export interface DashboardHookResult {
  data: DashboardData | null;
  raw: DashboardRawInput | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  pulse: number;
  status: RealtimeStatus;
}

// Fallback polling interval when the realtime WebSocket is not live
const POLL_INTERVAL_MS = 30_000;

// ── useDashboardData ──────────────────────────────────────────────────────────
// Manages dashboard data: initial load, 30s polling fallback, realtime subscription,
// and a tab-visibility refresh so the data stays fresh when the user switches back.
// `window` switches the aggregation between a 7-day or 30-day period and triggers a refetch.
// `typeFilter` re-aggregates locally (no refetch) to drill into a single content type.
export function useDashboardData(
  window: TimeWindow = 'week',
  typeFilter: ContentType | null = null
) {
  const [raw, setRaw] = useState<DashboardRawInput | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0); // incremented on each refresh to animate the status dot
  const [status, setStatus] = useState<RealtimeStatus>('connecting');
  const pendingRefresh = useRef<number | null>(null);
  const inFlight = useRef(false); // guard: skip if a fetch is already in progress
  // Capture the latest window in a ref so realtime/poll callbacks always read the current value
  const windowRef = useRef<TimeWindow>(window);
  windowRef.current = window;
  // Capture status in a ref so the poll callback always sees the current value
  const statusRef = useRef<RealtimeStatus>(status);
  statusRef.current = status;

  const load = useCallback(async (silent = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      if (!silent) setError(null);
      const r = await fetchDashboardRaw(windowRef.current);
      setRaw(r);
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

    // Fallback poll: only runs when realtime is NOT live. When status === 'live'
    // the WebSocket already pushes every insert/update, so polling would just
    // double the Supabase load. We still tick the pulse dot so the live indicator
    // visibly breathes.
    const pollId = globalThis.setInterval(() => {
      if (statusRef.current === 'live') {
        setPulse((p) => p + 1);
        return;
      }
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

  // Re-aggregate locally whenever raw rows OR the type filter change — no refetch
  const data: DashboardData | null = useMemo(
    () => (raw ? aggregateDashboardData(raw, typeFilter) : null),
    [raw, typeFilter]
  );

  return { data, raw, loading, error, refresh, pulse, status };
}
