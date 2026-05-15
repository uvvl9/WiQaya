import React, { useMemo } from 'react';
import { useLocale } from '../../lib/LocaleContext';
import { useTheme } from '../../lib/ThemeContext';
// TranslationKey not needed directly in this file
import { TimeWindow } from '../../types';
import { DashboardHookResult } from '../../lib/useDashboardData';
import {
  aggregateHourly,
  aggregateDailyTrend,
  aggregateSeverityTrend,
  computeAnalyticsKPIs,
  collectPostTypes,
} from '../../lib/queries';
import { TYPE_COLORS, RISK_COLORS, BarChart2Icon, TrendUpIcon, ClockIcon, PercentIcon } from '../../constants';
import KPICard from './KPICard';
import {
  ResponsiveContainer,
  AreaChart, Area,
  BarChart, Bar,
  XAxis, YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend,
} from 'recharts';
import { CONTENT_TYPES } from '../../types';

interface Props {
  hookResult: DashboardHookResult;
  timeWindow: TimeWindow;
  setTimeWindow: (w: TimeWindow) => void;
}

function ChartCard({ title, subtitle, children, isLight }: { title: string; subtitle: string; children: React.ReactNode; isLight: boolean }) {
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold" style={{ color: isLight ? '#1F2937' : '#E5E7EB' }}>{title}</h3>
        <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

const TOOLTIP_STYLE = {
  contentStyle: { background: '#161B22', border: '1px solid #30363D', borderRadius: 10, fontSize: 11, color: '#E5E7EB' },
  itemStyle: { color: '#E5E7EB' },
  labelStyle: { color: '#9CA3AF' },
  cursor: { fill: 'rgba(255,255,255,0.04)' },
};

const AnalyticsPage: React.FC<Props> = ({ hookResult }) => {
  const { raw, loading } = hookResult;
  const { t } = useLocale();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const rows = raw?.rows ?? [];

  const kpis = useMemo(() => (rows.length ? computeAnalyticsKPIs(rows) : null), [rows]);
  const hourly = useMemo(() => aggregateHourly(rows), [rows]);
  const daily = useMemo(() => aggregateDailyTrend(rows, 30), [rows]);
  const sevTrend = useMemo(() => aggregateSeverityTrend(rows, 14), [rows]);

  const categoryData = useMemo(() => {
    return CONTENT_TYPES.map((ct) => ({
      name: ct,
      count: rows.filter((r) => collectPostTypes(r).has(ct)).length,
      color: TYPE_COLORS[ct],
    }));
  }, [rows]);

  if (loading && !raw) {
    return (
      <div className="px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card rounded-2xl h-28 shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card rounded-2xl h-64 shimmer" />
          ))}
        </div>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="px-6 py-20 text-center">
        <p className="text-gray-500">{t('analytics.noData')}</p>
      </div>
    );
  }

  const growthVal = kpis?.weeklyGrowthPct ?? 0;
  const growthStr = (growthVal >= 0 ? '+' : '') + growthVal + '%';
  const growthColor = growthVal > 0 ? '#DC2626' : growthVal < 0 ? '#10B981' : '#6B7280';

  return (
    <div className="px-6 py-10 flex flex-col gap-6 min-h-[calc(100vh-72px)]">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <BarChart2Icon className="w-4 h-4 text-[color:var(--color-brand-secondary)]" />
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-[color:var(--color-brand-secondary)]">
            {t('analytics.title')}
          </span>
        </div>
        <h1 className="text-3xl font-bold" style={{ color: isLight ? '#111827' : '#ffffff' }}>{t('analytics.title')}</h1>
        <p className="text-sm mt-1" style={{ color: isLight ? '#6B7280' : '#9CA3AF' }}>{t('analytics.subtitle')}</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title={t('analytics.kpi.weeklyGrowth')}
          value={growthStr}
          sublabel={t('analytics.kpi.weeklyGrowth.sub')}
          accent={growthColor}
          icon={<TrendUpIcon className="w-5 h-5" />}
          delay={0}
        />
        <KPICard
          title={t('analytics.kpi.peakDay')}
          value={kpis?.peakDayOfWeek ?? '—'}
          sublabel={t('analytics.kpi.peakDay.sub')}
          accent="#A855F7"
          icon={<ClockIcon className="w-5 h-5" />}
          delay={0.05}
        />
        <KPICard
          title={t('analytics.kpi.avgPerDay')}
          value={String(kpis?.avgDetectionsPerDay ?? 0)}
          sublabel={t('analytics.kpi.avgPerDay.sub')}
          accent="#00A99D"
          icon={<BarChart2Icon className="w-5 h-5" />}
          delay={0.1}
        />
        <KPICard
          title={t('analytics.kpi.highSeverityRatio')}
          value={`${kpis?.highSeverityRatioPct ?? 0}%`}
          sublabel={t('analytics.kpi.highSeverityRatio.sub')}
          accent="#DC2626"
          icon={<PercentIcon className="w-5 h-5" />}
          delay={0.15}
        />
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Daily Detection Trend */}
        <ChartCard title={t('analytics.chart.dailyTrend')} subtitle={t('analytics.chart.dailyTrend.sub')} isLight={isLight}>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00A99D" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#00A99D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="label" tick={{ fill: '#6B7280', fontSize: 9 }} axisLine={false} tickLine={false}
                  interval={Math.floor(daily.length / 6)} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [v, t('analytics.incidents')]} />
                <Area type="monotone" dataKey="count" stroke="#00A99D" strokeWidth={2}
                  fill="url(#dailyGrad)" dot={false} activeDot={{ r: 4, fill: '#00A99D' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Hourly Activity */}
        <ChartCard title={t('analytics.chart.hourly')} subtitle={t('analytics.chart.hourly.sub')} isLight={isLight}>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly} barSize={8} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="label" tick={{ fill: '#6B7280', fontSize: 8 }} axisLine={false} tickLine={false}
                  interval={3} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [v, t('analytics.detections')]} />
                <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                  {hourly.map((entry) => (
                    <Cell
                      key={entry.hour}
                      fill={entry.count === Math.max(...hourly.map(h => h.count)) ? '#00A99D' : '#00A99D55'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Severity Trend */}
        <ChartCard title={t('analytics.chart.severityTrend')} subtitle={t('analytics.chart.severityTrend.sub')} isLight={isLight}>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sevTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="highGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={RISK_COLORS.High} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={RISK_COLORS.High} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="medGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={RISK_COLORS.Medium} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={RISK_COLORS.Medium} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="lowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={RISK_COLORS.Low} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={RISK_COLORS.Low} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="label" tick={{ fill: '#6B7280', fontSize: 9 }} axisLine={false} tickLine={false} interval={2} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                <Area type="monotone" dataKey="high" stroke={RISK_COLORS.High} strokeWidth={1.5} fill="url(#highGrad)" dot={false} name="High" />
                <Area type="monotone" dataKey="medium" stroke={RISK_COLORS.Medium} strokeWidth={1.5} fill="url(#medGrad)" dot={false} name="Medium" />
                <Area type="monotone" dataKey="low" stroke={RISK_COLORS.Low} strokeWidth={1.5} fill="url(#lowGrad)" dot={false} name="Low" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Category Comparison */}
        <ChartCard title={t('analytics.chart.categoryComparison')} subtitle={t('analytics.chart.categoryComparison.sub')} isLight={isLight}>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" barSize={14} margin={{ top: 4, right: 16, left: 16, bottom: 0 }}>
                <XAxis type="number" tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} width={72}
                  tickFormatter={(v: string) => v} />
                <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [v, t('analytics.detections')]} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
};

export default AnalyticsPage;
