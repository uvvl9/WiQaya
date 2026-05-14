import React from 'react';
import { motion } from 'motion/react';
import { useLocale } from '../../lib/LocaleContext';
import { TranslationKey } from '../../lib/translations';
import { generateReport } from '../../lib/report';
import { ContentType, CONTENT_TYPES, TimeWindow } from '../../types';
import { DashboardHookResult } from '../../lib/useDashboardData';
import { getThreatFeedRows } from '../../lib/queries';
import { RISK_COLORS, TYPE_COLORS } from '../../constants';
import KPICard from './KPICard';
import RiskPieChart from './RiskPieChart';
import WeeklyLineChart from './WeeklyLineChart';
import TypeBarChart from './TypeBarChart';
import RiskRadarChart from './RiskRadarChart';
import {
  ScanIcon,
  DatabaseIcon,
  PercentIcon,
  TrendUpIcon,
  PulseIcon,
  ClockIcon,
} from '../../constants';

const statusMeta: Record<string, { labelKey: TranslationKey; color: string; descKey: TranslationKey }> = {
  connecting: { labelKey: 'dashboard.status.connecting', color: '#F59E0B', descKey: 'dashboard.status.connecting.desc' },
  live:       { labelKey: 'dashboard.status.live',       color: '#00A99D', descKey: 'dashboard.status.live.desc' },
  polling:    { labelKey: 'dashboard.status.polling',    color: '#F59E0B', descKey: 'dashboard.status.polling.desc' },
  error:      { labelKey: 'dashboard.status.polling',    color: '#F59E0B', descKey: 'dashboard.status.error.desc' },
};

interface Props {
  timeWindow: TimeWindow;
  setTimeWindow: (w: TimeWindow) => void;
  selectedType: ContentType | null;
  setSelectedType: (t: ContentType | null) => void;
  hookResult: DashboardHookResult;
}

const OverviewPage: React.FC<Props> = ({
  timeWindow,
  setTimeWindow,
  selectedType,
  setSelectedType,
  hookResult,
}) => {
  const { data, raw, loading, error, pulse, status, refresh } = hookResult;
  const { t, locale } = useLocale();
  const meta = statusMeta[status] ?? statusMeta.connecting;
  const isMonth = timeWindow === 'month';

  const onGenerateReport = () => {
    if (!data) return;
    generateReport({ data, locale, t, window: timeWindow });
  };

  const recentThreats = React.useMemo(() => {
    if (!raw) return [];
    return getThreatFeedRows(raw.rows, 8);
  }, [raw]);

  if (loading && !data) {
    return (
      <div className="px-6 py-10 flex gap-4">
        <div className="flex-1 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="glass-card rounded-2xl h-32 shimmer" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <div className="glass-card rounded-2xl h-80 shimmer" />
            <div className="lg:col-span-2 glass-card rounded-2xl h-80 shimmer" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 glass-card rounded-2xl h-80 shimmer" />
            <div className="glass-card rounded-2xl h-80 shimmer" />
          </div>
        </div>
        <div className="w-64 flex-shrink-0 glass-card rounded-2xl h-48 shimmer" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="glass-card rounded-2xl p-10 border border-[color:var(--color-risk-high)]/40">
          <h2 className="text-xl font-bold text-[color:var(--color-risk-high)] mb-2">
            {t('dashboard.loading.failed')}
          </h2>
          <p className="text-sm text-gray-400 font-mono break-all">{error}</p>
          <p className="text-xs text-gray-500 mt-4">
            {t('dashboard.loading.hint')}
            <code className="mx-1 px-1.5 py-0.5 bg-white/5 rounded">post</code>,
            <code className="mx-1 px-1.5 py-0.5 bg-white/5 rounded">post_content_type</code>.
          </p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const localeCode = locale === 'ar' ? 'ar-EG' : undefined;
  const lastUpdatedLabel = data.lastUpdated.toLocaleTimeString(localeCode, {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });

  const trendingTypeLabel = data.kpis.trendingType
    ? t(`type.${data.kpis.trendingType}` as TranslationKey)
    : '—';

  return (
    <div className="px-6 py-10 flex gap-5 min-h-[calc(100vh-72px)]">
      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2" title={t(meta.descKey)}>
              <motion.span
                key={pulse}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35 }}
                className="relative flex h-2.5 w-2.5"
              >
                <span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping" style={{ background: meta.color }} />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: meta.color }} />
              </motion.span>
              <span className="text-xs uppercase tracking-[0.2em] font-semibold" style={{ color: meta.color }}>
                {t(meta.labelKey)} · {t(meta.descKey)}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-white">{t('dashboard.title')}</h1>
            <p className="text-sm text-gray-400 mt-1">{t('dashboard.subtitle')}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            <label className="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-card ring-1 ring-white/5 text-xs font-semibold" title={t('dashboard.filter.type.title')}>
              <span className="text-gray-400">{t('dashboard.filter.type.label')}</span>
              <select
                value={selectedType ?? ''}
                onChange={(e) => setSelectedType(e.target.value === '' ? null : (e.target.value as ContentType))}
                className="bg-transparent text-white focus:outline-none cursor-pointer pe-1"
              >
                <option value="" className="bg-[color:var(--color-bg-light)] text-white">{t('dashboard.filter.type.all')}</option>
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct} value={ct} className="bg-[color:var(--color-bg-light)] text-white">
                    {t(`type.${ct}` as TranslationKey)}
                  </option>
                ))}
              </select>
            </label>
            <div role="group" aria-label={t('dashboard.window.label')} className="relative inline-flex items-center p-1 rounded-xl glass-card ring-1 ring-white/5">
              {(['week', 'month'] as const).map((w) => {
                const active = timeWindow === w;
                return (
                  <button key={w} type="button" onClick={() => setTimeWindow(w)} aria-pressed={active ? 'true' : 'false'} title={t(`dashboard.window.${w}.title` as TranslationKey)} className="relative px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors">
                    {active && (
                      <motion.span layoutId="window-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} className="absolute inset-0 rounded-lg bg-[color:var(--color-brand-secondary)] shadow-md shadow-[color:var(--color-brand-secondary)]/30" />
                    )}
                    <span className={active ? 'relative text-[color:var(--color-bg-dark)]' : 'relative text-gray-400 hover:text-white transition-colors'}>
                      {t(`dashboard.window.${w}` as TranslationKey)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="text-end text-xs text-gray-500">
              {t('dashboard.lastUpdated')}
              <div className="text-sm text-gray-300 font-mono tabular-nums mt-0.5">{lastUpdatedLabel}</div>
            </div>
            <button onClick={() => refresh()} className="px-3 py-2 rounded-xl text-xs font-semibold text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-brand-secondary)]/40 bg-[color:var(--color-brand-secondary)]/10 hover:bg-[color:var(--color-brand-secondary)]/20 transition-colors" title={t('dashboard.refresh.title')}>
              {t('dashboard.refresh')}
            </button>
            <button onClick={onGenerateReport} disabled={!data} className="px-3 py-2 rounded-xl text-xs font-semibold text-[color:var(--color-bg-dark)] bg-[color:var(--color-brand-secondary)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-[color:var(--color-brand-secondary)]/30 transition-all" title={t('dashboard.report.title')}>
              {t('dashboard.report')}
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPICard title={t('kpi.detectedToday')} value={data.kpis.tweetsDetectedToday.toLocaleString()} sublabel={t('kpi.detectedToday.sub')} accent="#DC2626" icon={<PulseIcon className="w-5 h-5" />} delay={0} />
          <KPICard title={t('kpi.totalScanned')} value={data.kpis.totalScanned.toLocaleString()} sublabel={t('kpi.totalScanned.sub')} accent="#00A99D" icon={<DatabaseIcon className="w-5 h-5" />} delay={0.05} />
          <KPICard title={t(isMonth ? 'kpi.harmfulMonth' : 'kpi.harmfulWeek')} value={`${data.kpis.harmfulPercentWeek}%`} sublabel={t(isMonth ? 'kpi.harmfulMonth.sub' : 'kpi.harmfulWeek.sub')} accent="#F59E0B" icon={<PercentIcon className="w-5 h-5" />} delay={0.1} />
          <KPICard title={t('kpi.trendingType')} value={trendingTypeLabel} sublabel={t(isMonth ? 'kpi.trendingType.sub.month' : 'kpi.trendingType.sub')} accent="#FFC72C" icon={<TrendUpIcon className="w-5 h-5" />} delay={0.15} />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
          <div className="lg:col-span-1"><RiskPieChart data={data.riskDistribution} window={timeWindow} /></div>
          <div className="lg:col-span-2"><WeeklyLineChart data={data.weeklyIncidents} window={timeWindow} /></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2"><TypeBarChart data={data.typeBreakdown} window={timeWindow} selectedType={selectedType} /></div>
          <div className="lg:col-span-1"><RiskRadarChart data={data.riskRadar} window={timeWindow} /></div>
        </div>

        {/* Footer */}
        <div className="mt-auto pt-8 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.2em] text-gray-600">
          <ScanIcon className="w-3 h-3" />
          {status === 'live' ? t('dashboard.footer.realtime') : t('dashboard.footer.polling')}
        </div>
      </div>

      {/* Recent Activity Panel */}
      <div className="w-60 flex-shrink-0">
        <div className="glass-card rounded-2xl p-4 sticky top-6">
          <div className="flex items-center gap-2 mb-1">
            <ClockIcon className="w-4 h-4 text-[color:var(--color-brand-secondary)]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-300">{t('overview.recentActivity')}</h3>
          </div>
          <p className="text-[11px] text-gray-500 mb-4">{t('overview.recentActivity.subtitle')}</p>

          {recentThreats.length === 0 ? (
            <p className="text-xs text-gray-600 text-center py-4">{t('overview.recentActivity.empty')}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {recentThreats.map((row) => {
                const riskColor = row.risk_level
                  ? RISK_COLORS[row.risk_level === 'low' ? 'Low' : row.risk_level === 'medium' ? 'Medium' : 'High'] ?? '#888'
                  : '#888';
                const cat = row.categories[0];
                const catColor = cat ? TYPE_COLORS[cat] : '#888';
                const ts = new Date(row.analyzed_at.endsWith('Z') ? row.analyzed_at : row.analyzed_at + 'Z');
                const timeStr = ts.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
                return (
                  <div key={row.post_id} className="flex flex-col gap-0.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-gray-500">{timeStr}</span>
                      <span
                        className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full"
                        style={{ background: `${riskColor}20`, color: riskColor }}
                      >
                        {row.risk_level ?? '—'}
                      </span>
                    </div>
                    {cat && (
                      <span
                        className="text-[10px] font-medium"
                        style={{ color: catColor }}
                      >
                        {cat}
                      </span>
                    )}
                    <span className="text-[10px] text-gray-600 font-mono">#{row.post_id}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OverviewPage;
