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
  ThreatFeedRow,
  HourlyBucket,
  DailyBucket,
  SeverityDayBucket,
} from '../types';

// ── Date Utilities ────────────────────────────────────────────────────────────
// KSA is always UTC+3 with no DST. All "day" boundaries are computed in KSA
// time so that the dashboard's "today" matches what users in Saudi Arabia see,
// even in the early morning hours before 03:00 KSA (which is still UTC-previous-day).
const KSA_OFFSET_MS = 3 * 60 * 60 * 1000;

// Returns the UTC instant that corresponds to midnight KSA on the day d falls in.
// Example: d = May 16 22:00 UTC (= May 17 01:00 KSA) → returns May 16 21:00 UTC (= May 17 00:00 KSA).
export const startOfDay = (d: Date) => {
  const shifted = new Date(d.getTime() + KSA_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - KSA_OFFSET_MS);
};

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
};

// Returns the YYYY-MM-DD date string in KSA time.
export const dayKey = (d: Date) => {
  const ksa = new Date(d.getTime() + KSA_OFFSET_MS);
  return ksa.toISOString().slice(0, 10);
};

// Chart axis labels — format using the KSA calendar date, not the UTC date.
export const shortLabel = (d: Date, window: TimeWindow = 'week') => {
  const ksaDate = new Date(d.getTime() + KSA_OFFSET_MS);
  return window === 'month'
    ? ksaDate.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
    : ksaDate.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', day: 'numeric' });
};

// Supabase stores `analyzed_at` as TIMESTAMP (without time zone) with NOW() = UTC.
// PostgREST returns the value without a trailing `Z`, so new Date() parses it
// as local time — shifting early-morning posts into the previous day's bucket.
// Force UTC interpretation by appending `Z` when no offset is present.
export const parseTimestamp = (s: string): Date => {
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
  // Supabase's default page size is 1000 rows. We paginate in batches of 1000
  // until a batch comes back shorter than the page size, meaning we've reached the end.
  const PAGE = 1000;
  const select = 'post_id, external_post_id, overall_risk_id, text_risk_id, analyzed_at, post_content_type(type_id), image(image_content_type(type_id))';
  const allRows: PostRow[] = [];
  let from = 0;

  while (true) {
    const { data: page, error: pageErr } = await supabase
      .from('post')
      .select(select)
      .gte('analyzed_at', startWindow.toISOString())
      .order('analyzed_at', { ascending: false })
      .range(from, from + PAGE - 1);

    if (pageErr) throw pageErr;
    const batch = (page ?? []) as PostRow[];
    allRows.push(...batch);

    // If we got fewer rows than the page size we've reached the last page
    if (batch.length < PAGE) break;
    from += PAGE;
  }

  const rows = allRows;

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

export function isHarmful(r: PostRow): boolean {
  const id = r.overall_risk_id ?? r.text_risk_id;
  if (id) {
    const lvl = RISK_ID_TO_LEVEL[id];
    if (lvl === 'low' || lvl === 'medium' || lvl === 'high') return true;
  }
  return collectPostTypes(r).size > 0;
}

export function collectPostTypes(r: PostRow): Set<ContentType> {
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

function freshTypeMap(): Record<ContentType, number> {
  return {
    Violence: 0,
    Harassment: 0,
    Hate: 0,
    Sexual: 0,
    Selfharm: 0,
  };
}

// ── Sub-page Aggregations ─────────────────────────────────────────────────────

export function getThreatFeedRows(rows: PostRow[], limit = 100): ThreatFeedRow[] {
  return rows
    .filter(isHarmful)
    .slice(0, limit)
    .map((r) => {
      const id = r.overall_risk_id ?? r.text_risk_id;
      return {
        post_id: r.post_id,
        external_post_id: r.external_post_id ?? null,
        analyzed_at: r.analyzed_at,
        risk_level: id ? (RISK_ID_TO_LEVEL[id] ?? null) : null,
        categories: Array.from(collectPostTypes(r)),
      };
    });
}

export function aggregateHourly(rows: PostRow[]): HourlyBucket[] {
  const HOUR_LABELS = [
    '12AM','1AM','2AM','3AM','4AM','5AM','6AM','7AM','8AM','9AM','10AM','11AM',
    '12PM','1PM','2PM','3PM','4PM','5PM','6PM','7PM','8PM','9PM','10PM','11PM',
  ];
  const buckets: HourlyBucket[] = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    label: HOUR_LABELS[h],
    count: 0,
  }));
  for (const r of rows) {
    if (!isHarmful(r)) continue;
    const h = (parseTimestamp(r.analyzed_at).getUTCHours() + 3) % 24; // KSA = UTC+3
    buckets[h].count++;
  }
  return buckets;
}

export function aggregateDailyTrend(rows: PostRow[], days = 30): DailyBucket[] {
  const today = startOfDay(new Date());
  const buckets: DailyBucket[] = Array.from({ length: days }, (_, i) => {
    const d = addDays(today, -(days - 1 - i));
    return { date: dayKey(d), label: shortLabel(d, 'month'), count: 0 };
  });
  const byDate = new Map(buckets.map((b, i) => [b.date, i]));
  for (const r of rows) {
    if (!isHarmful(r)) continue;
    const k = dayKey(startOfDay(parseTimestamp(r.analyzed_at)));
    const idx = byDate.get(k);
    if (idx !== undefined) buckets[idx].count++;
  }
  return buckets;
}

export function aggregateSeverityTrend(rows: PostRow[], days = 14): SeverityDayBucket[] {
  const today = startOfDay(new Date());
  const buckets: SeverityDayBucket[] = Array.from({ length: days }, (_, i) => {
    const d = addDays(today, -(days - 1 - i));
    return { date: dayKey(d), label: shortLabel(d, 'week'), low: 0, medium: 0, high: 0 };
  });
  const byDate = new Map(buckets.map((b, i) => [b.date, i]));
  for (const r of rows) {
    const k = dayKey(startOfDay(parseTimestamp(r.analyzed_at)));
    const idx = byDate.get(k);
    if (idx === undefined) continue;
    const id = r.overall_risk_id ?? r.text_risk_id;
    const lvl = id ? RISK_ID_TO_LEVEL[id] : null;
    if (lvl === 'low') buckets[idx].low++;
    else if (lvl === 'medium') buckets[idx].medium++;
    else if (lvl === 'high') buckets[idx].high++;
  }
  return buckets;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeAnalyticsKPIs(rows: PostRow[]) {
  const now = new Date();
  const startThisWeek = addDays(startOfDay(now), -7);
  const startLastWeek = addDays(startOfDay(now), -14);

  const thisWeek = rows.filter(r => parseTimestamp(r.analyzed_at) >= startThisWeek && isHarmful(r)).length;
  const lastWeek = rows.filter(r => {
    const t = parseTimestamp(r.analyzed_at);
    return t >= startLastWeek && t < startThisWeek && isHarmful(r);
  }).length;
  const weeklyGrowthPct = lastWeek === 0
    ? (thisWeek > 0 ? 100 : 0)
    : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  const dayCounts = Array(7).fill(0);
  for (const r of rows) {
    if (!isHarmful(r)) continue;
    // Use KSA day-of-week so posts after 21:00 UTC (midnight KSA) land on the correct day.
    const ksaTime = new Date(parseTimestamp(r.analyzed_at).getTime() + KSA_OFFSET_MS);
    dayCounts[ksaTime.getUTCDay()]++;
  }
  const maxDayIdx = dayCounts.indexOf(Math.max(...dayCounts));
  const peakDayOfWeek = DAY_NAMES[maxDayIdx];

  const startPeriod = addDays(startOfDay(now), -29);
  const periodHarmful = rows.filter(r => parseTimestamp(r.analyzed_at) >= startPeriod && isHarmful(r));
  const avgDetectionsPerDay = parseFloat((periodHarmful.length / 30).toFixed(1));

  const highCount = periodHarmful.filter(r => {
    const id = r.overall_risk_id ?? r.text_risk_id;
    return id && RISK_ID_TO_LEVEL[id] === 'high';
  }).length;
  const highSeverityRatioPct = periodHarmful.length
    ? Math.round((highCount / periodHarmful.length) * 100)
    : 0;

  return { weeklyGrowthPct, peakDayOfWeek, avgDetectionsPerDay, highSeverityRatioPct };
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
