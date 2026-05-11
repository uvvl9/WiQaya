import { supabase } from './supabase';
import {
  DashboardData,
  PostRow,
  RISK_ID_TO_LEVEL,
  TYPE_ID_TO_NAME,
  CONTENT_TYPES,
  ContentType,
  RiskSlice,
  WeeklyIncident,
  TypeCount,
  RadarPoint,
  TimeWindow,
} from '../types';

// ── Date Utilities ────────────────────────────────────────────────────────────

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

// Week mode shows weekday + day ("Mon 5"); month mode shows month + day ("May 5")
// since 30 weekday labels would overflow the X axis.
const shortLabel = (d: Date, window: TimeWindow = 'week') =>
  window === 'month'
    ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });

// Supabase stores `analyzed_at` as TIMESTAMP (without time zone) with NOW() = UTC.
// PostgREST returns the value without a trailing `Z`, so new Date() parses it
// as local time — shifting early-morning posts into the previous day's bucket.
// Force UTC interpretation by appending `Z` when no offset is present.
const parseTimestamp = (s: string): Date => {
  if (/z$|[+-]\d{2}:?\d{2}$/i.test(s)) return new Date(s);
  return new Date(s + 'Z');
};

// ── Raw input shape ───────────────────────────────────────────────────────────
// Returned by fetchDashboardRaw() and consumed by aggregateDashboardData(). Keeping
// the raw rows in memory lets the dashboard re-aggregate locally when the user
// changes the type filter — no extra Supabase round-trip needed.
export interface DashboardRawInput {
  rows: PostRow[];
  totalScanned: number;
  window: TimeWindow;
  fetchedAt: Date;
}

// ── Raw Fetch ─────────────────────────────────────────────────────────────────
// Pulls the raw rows + total count from Supabase. No aggregation happens here.
export async function fetchDashboardRaw(
  window: TimeWindow = 'week'
): Promise<DashboardRawInput> {
  const periodDays = window === 'month' ? 30 : 7;

  const now = new Date();
  const startToday = startOfDay(now);
  const startWindow = addDays(startToday, -(periodDays * 2 - 1)); // fetch two periods so radar can compare

  // Fetch posts with their text and image content types for the past 2×periodDays
  const { data: recent, error: recentErr } = await supabase
    .from('post')
    .select(
      'post_id, overall_risk_id, text_risk_id, analyzed_at, post_content_type(type_id), image(image_content_type(type_id))'
    )
    .gte('analyzed_at', startWindow.toISOString())
    .order('analyzed_at', { ascending: false });

  if (recentErr) throw recentErr;
  const rows = (recent ?? []) as PostRow[];

  // All-time total count for the "Total Scanned" KPI card
  const { count: totalScanned, error: countErr } = await supabase
    .from('post')
    .select('*', { count: 'exact', head: true });

  if (countErr) throw countErr;

  return {
    rows,
    totalScanned: totalScanned ?? 0,
    window,
    fetchedAt: now,
  };
}

// ── Aggregation ───────────────────────────────────────────────────────────────
// Pure function: builds DashboardData from raw rows. When typeFilter is set, the
// pie chart and the line chart restrict to posts containing that type. KPI cards,
// type bar chart, and radar chart stay anchored on the unfiltered totals so the
// user keeps the global context while drilling into one type.
export function aggregateDashboardData(
  input: DashboardRawInput,
  typeFilter: ContentType | null = null
): DashboardData {
  const { rows, totalScanned, window, fetchedAt } = input;
  const periodDays = window === 'month' ? 30 : 7;

  const startToday = startOfDay(fetchedAt);
  const startCurrent = addDays(startToday, -(periodDays - 1));

  // KPI 1: harmful posts detected today (unfiltered — KPI cards represent overall stats)
  const tweetsDetectedToday = rows.filter((r) => {
    const t = parseTimestamp(r.analyzed_at);
    return t >= startToday && isHarmful(r);
  }).length;

  // Split rows into current and previous periods
  const thisPeriod = rows.filter((r) => parseTimestamp(r.analyzed_at) >= startCurrent);
  const thisPeriodHarmful = thisPeriod.filter(isHarmful).length;
  const harmfulPercentWeek = thisPeriod.length
    ? Math.round((thisPeriodHarmful / thisPeriod.length) * 100)
    : 0;

  // Aggregate content-type counts for current and previous periods (used by radar + bar)
  const typeCountsCurrent: Record<ContentType, number> = freshTypeMap();
  const typeCountsPrev: Record<ContentType, number> = freshTypeMap();
  for (const r of rows) {
    const t = parseTimestamp(r.analyzed_at);
    const bucket = t >= startCurrent ? typeCountsCurrent : typeCountsPrev;
    const types = collectPostTypes(r);
    for (const name of types) bucket[name] += 1;
  }

  // KPI 4: content type with the highest count this period (unfiltered)
  let trendingType: ContentType | null = null;
  let trendingMax = 0;
  for (const ct of CONTENT_TYPES) {
    if (typeCountsCurrent[ct] > trendingMax) {
      trendingMax = typeCountsCurrent[ct];
      trendingType = ct;
    }
  }

  // Apply the type filter only to the slice used by pie + line charts
  const filteredThisPeriod = typeFilter
    ? thisPeriod.filter((r) => collectPostTypes(r).has(typeFilter))
    : thisPeriod;

  // Risk distribution for the pie chart
  const riskDistribution: RiskSlice[] = [
    { name: 'Low', value: 0 },
    { name: 'Medium', value: 0 },
    { name: 'High', value: 0 },
  ];
  for (const r of filteredThisPeriod) {
    const id = r.overall_risk_id ?? r.text_risk_id;
    const lvl = id ? RISK_ID_TO_LEVEL[id] : null;
    if (lvl === 'low') riskDistribution[0].value += 1;
    else if (lvl === 'medium') riskDistribution[1].value += 1;
    else if (lvl === 'high') riskDistribution[2].value += 1;
    else if (collectPostTypes(r).size > 0) riskDistribution[0].value += 1;
  }

  // Build daily incident buckets for the line chart (7 or 30 buckets)
  const weeklyIncidents: WeeklyIncident[] = [];
  for (let i = periodDays - 1; i >= 0; i--) {
    const d = addDays(startToday, -i);
    weeklyIncidents.push({
      date: dayKey(d),
      dateLabel: shortLabel(d, window),
      incidents: 0,
    });
  }
  const indexByDate = new Map(weeklyIncidents.map((w, idx) => [w.date, idx]));
  for (const r of filteredThisPeriod) {
    if (!isHarmful(r)) continue;
    const k = dayKey(startOfDay(parseTimestamp(r.analyzed_at)));
    const idx = indexByDate.get(k);
    if (idx !== undefined) weeklyIncidents[idx].incidents += 1;
  }

  // Per-type counts for the bar chart (unfiltered — bar chart dims unselected types instead)
  const typeBreakdown: TypeCount[] = CONTENT_TYPES.map((name) => ({
    name,
    count: typeCountsCurrent[name],
  }));

  // Radar chart: compare current period vs previous period per content type (unfiltered)
  const riskRadar: RadarPoint[] = CONTENT_TYPES.map((name) => ({
    type: name,
    current: typeCountsCurrent[name],
    previous: typeCountsPrev[name],
  }));

  return {
    kpis: {
      tweetsDetectedToday,
      totalScanned,
      harmfulPercentWeek,
      trendingType,
    },
    riskDistribution,
    weeklyIncidents,
    typeBreakdown,
    riskRadar,
    lastUpdated: new Date(),
  };
}

// ── Convenience: fetch + aggregate in one call ────────────────────────────────
// Kept for any caller that doesn't need the raw rows.
export async function fetchDashboardData(
  window: TimeWindow = 'week'
): Promise<DashboardData> {
  return aggregateDashboardData(await fetchDashboardRaw(window), null);
}

// ── Helper Functions ──────────────────────────────────────────────────────────

// A post is harmful if its risk level is low/medium/high, or if it has content types
// (content types are only assigned to non-safe posts, so their presence implies harmful)
function isHarmful(r: PostRow): boolean {
  const id = r.overall_risk_id ?? r.text_risk_id;
  if (id) {
    const lvl = RISK_ID_TO_LEVEL[id];
    if (lvl === 'low' || lvl === 'medium' || lvl === 'high') return true;
  }
  return collectPostTypes(r).size > 0;
}

// Collects all content types from both text analysis and image analysis on a single post
function collectPostTypes(r: PostRow): Set<ContentType> {
  const types = new Set<ContentType>();
  for (const ct of r.post_content_type ?? []) {
    const name = TYPE_ID_TO_NAME[ct.type_id];
    if (name) types.add(name);
  }
  for (const img of r.image ?? []) {
    for (const ict of img.image_content_type ?? []) {
      const name = TYPE_ID_TO_NAME[ict.type_id];
      if (name) types.add(name);
    }
  }
  return types;
}

// Returns a zeroed counter for each of the 5 content types
function freshTypeMap(): Record<ContentType, number> {
  return {
    Violence: 0,
    Harassment: 0,
    Hate: 0,
    Sexual: 0,
    Selfharm: 0,
  };
}

// ── Realtime Subscription ─────────────────────────────────────────────────────

export type RealtimeStatus = 'connecting' | 'live' | 'polling' | 'error';

// Subscribes to INSERT/UPDATE on the post table and calls onChange() on any change.
// Reports connection status so the dashboard can show live / polling / error indicators.
export function subscribeToPostChanges(
  onChange: () => void,
  onStatus?: (status: RealtimeStatus) => void
) {
  onStatus?.('connecting');
  const channel = supabase
    .channel('wiqaya-post-realtime')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'post' },
      () => onChange()
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'post' },
      () => onChange()
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onStatus?.('live');
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus?.('error');
      else if (status === 'CLOSED') onStatus?.('polling');
    });

  return () => {
    supabase.removeChannel(channel);
  };
}
