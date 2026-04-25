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
} from '../types';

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

const shortLabel = (d: Date) =>
  d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });

// Supabase stores `analyzed_at` as TIMESTAMP (without time zone) with NOW() = UTC.
// PostgREST returns the value without a trailing `Z`, so new Date() parses it
// as local time — shifting early-morning posts into the previous day's bucket.
// Force UTC interpretation by appending `Z` when no offset is present.
const parseTimestamp = (s: string): Date => {
  if (/z$|[+-]\d{2}:?\d{2}$/i.test(s)) return new Date(s);
  return new Date(s + 'Z');
};

export async function fetchDashboardData(): Promise<DashboardData> {
  const now = new Date();
  const startToday = startOfDay(now);
  const startWeek = addDays(startToday, -6);
  const startPrevWeek = addDays(startToday, -13);
  const startWindow = startPrevWeek;

  const { data: recent, error: recentErr } = await supabase
    .from('post')
    .select(
      'post_id, overall_risk_id, text_risk_id, analyzed_at, post_content_type(type_id), image(image_content_type(type_id))'
    )
    .gte('analyzed_at', startWindow.toISOString())
    .order('analyzed_at', { ascending: false });

  if (recentErr) throw recentErr;
  const rows = (recent ?? []) as PostRow[];

  const { count: totalScanned, error: countErr } = await supabase
    .from('post')
    .select('*', { count: 'exact', head: true });

  if (countErr) throw countErr;

  const tweetsDetectedToday = rows.filter((r) => {
    const t = parseTimestamp(r.analyzed_at);
    return t >= startToday && isHarmful(r);
  }).length;

  const thisWeek = rows.filter((r) => parseTimestamp(r.analyzed_at) >= startWeek);
  const thisWeekHarmful = thisWeek.filter(isHarmful).length;
  const harmfulPercentWeek = thisWeek.length
    ? Math.round((thisWeekHarmful / thisWeek.length) * 100)
    : 0;

  const typeCountsThisWeek: Record<ContentType, number> = freshTypeMap();
  const typeCountsPrevWeek: Record<ContentType, number> = freshTypeMap();

  for (const r of rows) {
    const t = parseTimestamp(r.analyzed_at);
    const bucket = t >= startWeek ? typeCountsThisWeek : typeCountsPrevWeek;
    const types = collectPostTypes(r);
    for (const name of types) bucket[name] += 1;
  }

  let trendingType: ContentType | null = null;
  let trendingMax = 0;
  for (const ct of CONTENT_TYPES) {
    if (typeCountsThisWeek[ct] > trendingMax) {
      trendingMax = typeCountsThisWeek[ct];
      trendingType = ct;
    }
  }

  const riskDistribution: RiskSlice[] = [
    { name: 'Low', value: 0 },
    { name: 'Medium', value: 0 },
    { name: 'High', value: 0 },
  ];
  for (const r of thisWeek) {
    const lvl = RISK_ID_TO_LEVEL[r.overall_risk_id ?? r.text_risk_id ?? 0];
    if (lvl === 'low') riskDistribution[0].value += 1;
    else if (lvl === 'medium') riskDistribution[1].value += 1;
    else if (lvl === 'high') riskDistribution[2].value += 1;
  }

  const weeklyIncidents: WeeklyIncident[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(startToday, -i);
    weeklyIncidents.push({
      date: dayKey(d),
      dateLabel: shortLabel(d),
      incidents: 0,
    });
  }
  const indexByDate = new Map(weeklyIncidents.map((w, idx) => [w.date, idx]));
  for (const r of thisWeek) {
    if (!isHarmful(r)) continue;
    const k = dayKey(startOfDay(parseTimestamp(r.analyzed_at)));
    const idx = indexByDate.get(k);
    if (idx !== undefined) weeklyIncidents[idx].incidents += 1;
  }

  const typeBreakdown: TypeCount[] = CONTENT_TYPES.map((name) => ({
    name,
    count: typeCountsThisWeek[name],
  }));

  const riskRadar: RadarPoint[] = CONTENT_TYPES.map((name) => ({
    type: name,
    current: typeCountsThisWeek[name],
    previous: typeCountsPrevWeek[name],
  }));

  return {
    kpis: {
      tweetsDetectedToday,
      totalScanned: totalScanned ?? 0,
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

function isHarmful(r: PostRow): boolean {
  const id = r.overall_risk_id ?? r.text_risk_id;
  if (!id) return false;
  const lvl = RISK_ID_TO_LEVEL[id];
  return lvl === 'low' || lvl === 'medium' || lvl === 'high';
}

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

function freshTypeMap(): Record<ContentType, number> {
  return {
    Violence: 0,
    Harassment: 0,
    Hate: 0,
    Sexual: 0,
    Selfharm: 0,
  };
}

export type RealtimeStatus = 'connecting' | 'live' | 'polling' | 'error';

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
