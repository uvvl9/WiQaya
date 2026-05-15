import React, { useMemo, useState } from 'react';
import { useLocale } from '../../lib/LocaleContext';
import { useTheme } from '../../lib/ThemeContext';
import { TranslationKey } from '../../lib/translations';
import { ContentType, CONTENT_TYPES, PostRow, ThreatFeedRow } from '../../types';
import { DashboardHookResult } from '../../lib/useDashboardData';
import {
  isHarmful, collectPostTypes, parseTimestamp, startOfDay, addDays, dayKey, shortLabel, getThreatFeedRows,
} from '../../lib/queries';
import { TYPE_COLORS, RISK_COLORS, TagIcon } from '../../constants';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, Cell,
} from 'recharts';

interface Props {
  hookResult: DashboardHookResult;
}

interface CategoryStats {
  total: number;
  periodCount: number;
  highSeverityPct: number;
  peakDay: string;
  trend: { label: string; count: number }[];
  severityBreakdown: { name: string; value: number; color: string }[];
  recent: ThreatFeedRow[];
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function computeCategoryStats(rows: PostRow[], cat: ContentType): CategoryStats {
  const catRows = rows.filter((r) => collectPostTypes(r).has(cat));
  const total = catRows.length;

  const now = new Date();
  const startPeriod = addDays(startOfDay(now), -29);
  const periodRows = catRows.filter((r) => parseTimestamp(r.analyzed_at) >= startPeriod && isHarmful(r));
  const periodCount = periodRows.length;

  const highCount = periodRows.filter((r) => {
    const id = r.overall_risk_id ?? r.text_risk_id;
    return id && [4].includes(id);
  }).length;
  const highSeverityPct = periodCount ? Math.round((highCount / periodCount) * 100) : 0;

  const dayCounts = Array(7).fill(0);
  for (const r of catRows) {
    if (!isHarmful(r)) continue;
    dayCounts[parseTimestamp(r.analyzed_at).getUTCDay()]++;
  }
  const maxIdx = dayCounts.indexOf(Math.max(...dayCounts));
  const peakDay = DAY_NAMES[maxIdx];

  // 14-day trend
  const today = startOfDay(now);
  const trendBuckets = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(today, -(13 - i));
    return { date: dayKey(d), label: shortLabel(d, 'week'), count: 0 };
  });
  const byDate = new Map(trendBuckets.map((b, i) => [b.date, i]));
  for (const r of catRows) {
    if (!isHarmful(r)) continue;
    const k = dayKey(startOfDay(parseTimestamp(r.analyzed_at)));
    const idx = byDate.get(k);
    if (idx !== undefined) trendBuckets[idx].count++;
  }

  const sevCounts = { low: 0, medium: 0, high: 0 };
  for (const r of periodRows) {
    const id = r.overall_risk_id ?? r.text_risk_id;
    if (id === 2) sevCounts.low++;
    else if (id === 3) sevCounts.medium++;
    else if (id === 4) sevCounts.high++;
  }
  const severityBreakdown = [
    { name: 'High', value: sevCounts.high, color: RISK_COLORS.High },
    { name: 'Medium', value: sevCounts.medium, color: RISK_COLORS.Medium },
    { name: 'Low', value: sevCounts.low, color: RISK_COLORS.Low },
  ];

  const recent = getThreatFeedRows(
    catRows.sort((a, b) => (b.analyzed_at > a.analyzed_at ? 1 : -1)),
    5
  );

  return { total, periodCount, highSeverityPct, peakDay, trend: trendBuckets, severityBreakdown, recent };
}

const TOOLTIP_STYLE = {
  contentStyle: { background: '#161B22', border: '1px solid #30363D', borderRadius: 10, fontSize: 11, color: '#E5E7EB' },
  itemStyle: { color: '#E5E7EB' },
  labelStyle: { color: '#9CA3AF' },
};

const CategoriesPage: React.FC<Props> = ({ hookResult }) => {
  const { raw, loading } = hookResult;
  const { t, locale } = useLocale();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const localeCode = locale === 'ar' ? 'ar-EG' : undefined;
  const [activeTab, setActiveTab] = useState<ContentType>('Violence');
  const titleColor = isLight ? '#111827' : '#ffffff';
  const dividerColor = isLight ? 'rgba(226,232,240,0.7)' : 'rgba(48,54,61,0.5)';

  const rows = raw?.rows ?? [];

  const stats = useMemo(() => computeCategoryStats(rows, activeTab), [rows, activeTab]);
  const color = TYPE_COLORS[activeTab];

  if (loading && !raw) {
    return (
      <div className="px-6 py-10">
        <div className="glass-card rounded-2xl h-16 shimmer mb-6" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="glass-card rounded-2xl h-28 shimmer" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl h-52 shimmer" />
          <div className="glass-card rounded-2xl h-52 shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-10 flex flex-col gap-6 min-h-[calc(100vh-72px)]">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <TagIcon className="w-4 h-4 text-[color:var(--color-brand-secondary)]" />
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-[color:var(--color-brand-secondary)]">
            {t('categories.title')}
          </span>
        </div>
        <h1 className="text-3xl font-bold" style={{ color: titleColor }}>{t('categories.title')}</h1>
        <p className="text-sm mt-1" style={{ color: isLight ? '#6B7280' : '#9CA3AF' }}>{t('categories.subtitle')}</p>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 flex-wrap">
        {CONTENT_TYPES.map((ct) => {
          const isActive = activeTab === ct;
          const c = TYPE_COLORS[ct];
          return (
            <button
              key={ct}
              onClick={() => setActiveTab(ct)}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
              style={{
                background: isActive ? `${c}22` : isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.03)',
                color: isActive ? c : isLight ? '#4B5563' : '#6B7280',
                border: isActive ? `1px solid ${c}55` : isLight ? '1px solid rgba(0,0,0,0.1)' : '1px solid rgba(255,255,255,0.06)',
                boxShadow: isActive ? `0 0 12px ${c}22` : 'none',
              }}
            >
              {t(`type.${ct}` as TranslationKey)}
            </button>
          );
        })}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('categories.kpi.total'), value: stats.total.toLocaleString(), sub: t('categories.detections') },
          { label: t('categories.kpi.weekly'), value: stats.periodCount.toLocaleString(), sub: 'last 30 days' },
          { label: t('categories.kpi.peakDay'), value: stats.peakDay, sub: t('analytics.kpi.peakDay.sub') },
          { label: t('categories.kpi.severityRatio'), value: `${stats.highSeverityPct}%`, sub: t('categories.ofTotal') },
        ].map((item, i) => (
          <div
            key={i}
            className="glass-card rounded-2xl p-4"
            style={{ borderColor: `${color}22` }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-1">{item.label}</p>
            <p className="text-2xl font-bold tabular-nums" style={{ color }}>{item.value}</p>
            <p className="text-xs text-gray-600 mt-1">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trend chart */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold mb-1" style={{ color: titleColor }}>{t('categories.trendChart')}</h3>
          <p className="text-xs text-gray-500 mb-4">
            {t(`type.${activeTab}` as TranslationKey)} · last 14 days
          </p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.trend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id={`catGrad-${activeTab}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="label" tick={{ fill: '#6B7280', fontSize: 9 }} axisLine={false} tickLine={false} interval={1} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [v, t('analytics.detections')]} />
                <Area type="monotone" dataKey="count" stroke={color} strokeWidth={2}
                  fill={`url(#catGrad-${activeTab})`} dot={false} activeDot={{ r: 4, fill: color }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity breakdown */}
        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold mb-1" style={{ color: titleColor }}>{t('categories.severityBreakdown')}</h3>
          <p className="text-xs text-gray-500 mb-4">last 30 days</p>
          <div className="h-32 mb-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.severityBreakdown} barSize={28}>
                <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip {...TOOLTIP_STYLE} cursor={false} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {stats.severityBreakdown.map((s) => (
                    <Cell key={s.name} fill={s.color} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col gap-1.5">
            {stats.severityBreakdown.map((s) => (
              <div key={s.name} className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                  <span className="text-xs text-gray-400">{s.name}</span>
                </div>
                <span className="text-xs font-semibold tabular-nums" style={{ color: s.color }}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Detections */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4" style={{ borderBottom: `1px solid ${dividerColor}` }}>
          <h3 className="text-sm font-semibold" style={{ color: titleColor }}>{t('categories.recentDetections')}</h3>
        </div>
        {stats.recent.length === 0 ? (
          <p className="px-5 py-8 text-sm text-gray-500 text-center">{t('categories.noDetections')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: `1px solid ${dividerColor}` }}>
                <th className="text-left px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">{t('threatFeed.col.time')}</th>
                <th className="text-left px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">{t('threatFeed.col.severity')}</th>
                <th className="text-left px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">{t('threatFeed.col.postId')}</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((row, idx) => {
                const ts = new Date(row.analyzed_at.endsWith('Z') ? row.analyzed_at : row.analyzed_at + 'Z');
                const timeStr = ts.toLocaleString(localeCode, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                const rc = row.risk_level === 'high' ? RISK_COLORS.High : row.risk_level === 'medium' ? RISK_COLORS.Medium : RISK_COLORS.Low;
                return (
                  <tr key={row.post_id} className="hover:bg-white/[0.02] transition-colors"
                    style={{ borderBottom: idx < stats.recent.length - 1 ? `1px solid ${dividerColor}` : undefined }}>
                    <td className="px-5 py-3 font-mono text-xs text-gray-400">{timeStr}</td>
                    <td className="px-5 py-3">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                        style={{ background: `${rc}18`, color: rc }}>
                        {row.risk_level ?? '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">#{row.post_id}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default CategoriesPage;
