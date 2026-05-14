// ── Core Domain Types ────────────────────────────────────────────────────────
export type RiskLevel = 'safe' | 'low' | 'medium' | 'high';
export type ContentType = 'Violence' | 'Harassment' | 'Hate' | 'Sexual' | 'Selfharm';
export type Page = 'Landing' | 'Dashboard' | 'Guideline' | 'About';
export type TimeWindow = 'week' | 'month';
export type DashboardSubPage = 'overview' | 'threat-feed' | 'analytics' | 'categories' | 'system-status';

// Maps Supabase integer IDs → risk level strings (matches the risk_level DB table)
export const RISK_ID_TO_LEVEL: Record<number, RiskLevel> = {
  1: 'safe',
  2: 'low',
  3: 'medium',
  4: 'high',
};

// Maps Supabase integer IDs → content type names (matches the content_type DB table)
export const TYPE_ID_TO_NAME: Record<number, ContentType> = {
  1: 'Violence',
  2: 'Harassment',
  3: 'Hate',
  4: 'Sexual',
  5: 'Selfharm',
};

export const CONTENT_TYPES: ContentType[] = [
  'Violence',
  'Harassment',
  'Hate',
  'Sexual',
  'Selfharm',
];

export const TYPE_NAME_TO_ID: Record<ContentType, number> = {
  Violence: 1,
  Harassment: 2,
  Hate: 3,
  Sexual: 4,
  Selfharm: 5,
};

// ── Database Row Types ───────────────────────────────────────────────────────
export interface PostRow {
  post_id: number;
  external_post_id?: string | null;
  overall_risk_id: number | null;
  text_risk_id: number | null;
  analyzed_at: string;
  post_content_type?: { type_id: number }[];
  image?: { image_content_type?: { type_id: number }[] }[];
}

export interface KpiStats {
  tweetsDetectedToday: number;
  totalScanned: number;
  harmfulPercentWeek: number;
  trendingType: ContentType | null;
}

export interface RiskSlice {
  name: 'Low' | 'Medium' | 'High';
  value: number;
}

export interface WeeklyIncident {
  date: string;
  dateLabel: string;
  incidents: number;
}

export interface TypeCount {
  name: ContentType;
  count: number;
}

export interface RadarPoint {
  type: ContentType;
  current: number;
  previous: number;
}

// ── Dashboard Data Shape ─────────────────────────────────────────────────────
// Complete object passed to all charts and KPI cards in the dashboard.
export interface DashboardData {
  kpis: KpiStats;
  riskDistribution: RiskSlice[];
  weeklyIncidents: WeeklyIncident[];
  typeBreakdown: TypeCount[];
  riskRadar: RadarPoint[];
  lastUpdated: Date;
}

// ── Sub-page Data Types ───────────────────────────────────────────────────────
export interface ThreatFeedRow {
  post_id: number;
  external_post_id: string | null;
  analyzed_at: string;
  risk_level: RiskLevel | null;
  categories: ContentType[];
}

export interface HourlyBucket {
  hour: number;
  label: string;
  count: number;
}

export interface DailyBucket {
  date: string;
  label: string;
  count: number;
}

export interface SeverityDayBucket {
  date: string;
  label: string;
  low: number;
  medium: number;
  high: number;
}
