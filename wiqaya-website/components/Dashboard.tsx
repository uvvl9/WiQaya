import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useDashboardData } from '../lib/useDashboardData';
import { useLocale } from '../lib/LocaleContext';
import { TranslationKey } from '../lib/translations';
import { generateReport } from '../lib/report';
import { ContentType, CONTENT_TYPES, TimeWindow } from '../types';
import KPICard from './dashboard/KPICard';
import RiskPieChart from './dashboard/RiskPieChart';
import WeeklyLineChart from './dashboard/WeeklyLineChart';
import TypeBarChart from './dashboard/TypeBarChart';
import RiskRadarChart from './dashboard/RiskRadarChart';
import {
  ScanIcon,
  DatabaseIcon,
  PercentIcon,
  TrendUpIcon,
  PulseIcon,
} from '../constants';

const statusMeta: Record<
  string,
  { labelKey: TranslationKey; color: string; descKey: TranslationKey }
> = {
  connecting: {
    labelKey: 'dashboard.status.connecting',
    color: '#F59E0B',
    descKey: 'dashboard.status.connecting.desc',
  },
  live: {
    labelKey: 'dashboard.status.live',
    color: '#00A99D',
    descKey: 'dashboard.status.live.desc',
  },
  polling: {
    labelKey: 'dashboard.status.polling',
    color: '#F59E0B',
    descKey: 'dashboard.status.polling.desc',
  },
  error: {
    labelKey: 'dashboard.status.polling',
    color: '#F59E0B',
    descKey: 'dashboard.status.error.desc',
  },
};

const Dashboard: React.FC = () => {
  const [window, setWindow] = useState<TimeWindow>('week');
  const [selectedType, setSelectedType] = useState<ContentType | null>(null);
  const { data, loading, error, pulse, status, refresh } = useDashboardData(window, selectedType);
  const { t, locale } = useLocale();
  const meta = statusMeta[status] ?? statusMeta.connecting;
  const isMonth = window === 'month';

  const onGenerateReport = () => {
    if (!data) return;
    generateReport({ data, locale, t, window });
  };

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-10">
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
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const trendingTypeLabel = data.kpis.trendingType
    ? t(`type.${data.kpis.trendingType}` as TranslationKey)
    : '—';

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col min-h-[calc(100vh-72px)]">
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
              <span
                className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping"
                style={{ background: meta.color }}
              />
              <span
                className="relative inline-flex rounded-full h-2.5 w-2.5"
                style={{ background: meta.color }}
              />
            </motion.span>
            <span
              className="text-xs uppercase tracking-[0.2em] font-semibold"
              style={{ color: meta.color }}
            >
              {t(meta.labelKey)} · {t(meta.descKey)}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white">{t('dashboard.title')}</h1>
          <p className="text-sm text-gray-400 mt-1">{t('dashboard.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap justify-end">
          <label
            className="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-card ring-1 ring-white/5 text-xs font-semibold"
            title={t('dashboard.filter.type.title')}
          >
            <span className="text-gray-400">{t('dashboard.filter.type.label')}</span>
            <select
              value={selectedType ?? ''}
              onChange={(e) =>
                setSelectedType(e.target.value === '' ? null : (e.target.value as ContentType))
              }
              className="bg-transparent text-white focus:outline-none cursor-pointer pe-1"
            >
              <option value="" className="bg-[color:var(--color-bg-light)] text-white">
                {t('dashboard.filter.type.all')}
              </option>
              {CONTENT_TYPES.map((ct) => (
                <option
                  key={ct}
                  value={ct}
                  className="bg-[color:var(--color-bg-light)] text-white"
                >
                  {t(`type.${ct}` as TranslationKey)}
                </option>
              ))}
            </select>
          </label>
          <div
            role="group"
            aria-label={t('dashboard.window.label')}
            className="relative inline-flex items-center p-1 rounded-xl glass-card ring-1 ring-white/5"
          >
            {(['week', 'month'] as const).map((w) => {
              const active = window === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWindow(w)}
                  aria-pressed={active ? 'true' : 'false'}
                  title={t(`dashboard.window.${w}.title` as TranslationKey)}
                  className="relative px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors"
                >
                  {active && (
                    <motion.span
                      layoutId="window-toggle-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[color:var(--color-brand-secondary)] shadow-md shadow-[color:var(--color-brand-secondary)]/30"
                    />
                  )}
                  <span
                    className={
                      active
                        ? 'relative text-[color:var(--color-bg-dark)]'
                        : 'relative text-gray-400 hover:text-white transition-colors'
                    }
                  >
                    {t(`dashboard.window.${w}` as TranslationKey)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="text-end text-xs text-gray-500">
            {t('dashboard.lastUpdated')}
            <div className="text-sm text-gray-300 font-mono tabular-nums mt-0.5">
              {lastUpdatedLabel}
            </div>
          </div>
          <button
            onClick={() => refresh()}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-brand-secondary)]/40 bg-[color:var(--color-brand-secondary)]/10 hover:bg-[color:var(--color-brand-secondary)]/20 transition-colors"
            title={t('dashboard.refresh.title')}
          >
            {t('dashboard.refresh')}
          </button>
          <button
            onClick={onGenerateReport}
            disabled={!data}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[color:var(--color-bg-dark)] bg-[color:var(--color-brand-secondary)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-[color:var(--color-brand-secondary)]/30 transition-all"
            title={t('dashboard.report.title')}
          >
            {t('dashboard.report')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard
          title={t('kpi.detectedToday')}
          value={data.kpis.tweetsDetectedToday.toLocaleString()}
          sublabel={t('kpi.detectedToday.sub')}
          accent="#DC2626"
          icon={<PulseIcon className="w-5 h-5" />}
          delay={0}
        />
        <KPICard
          title={t('kpi.totalScanned')}
          value={data.kpis.totalScanned.toLocaleString()}
          sublabel={t('kpi.totalScanned.sub')}
          accent="#00A99D"
          icon={<DatabaseIcon className="w-5 h-5" />}
          delay={0.05}
        />
        <KPICard
          title={t(isMonth ? 'kpi.harmfulMonth' : 'kpi.harmfulWeek')}
          value={`${data.kpis.harmfulPercentWeek}%`}
          sublabel={t(isMonth ? 'kpi.harmfulMonth.sub' : 'kpi.harmfulWeek.sub')}
          accent="#F59E0B"
          icon={<PercentIcon className="w-5 h-5" />}
          delay={0.1}
        />
        <KPICard
          title={t('kpi.trendingType')}
          value={trendingTypeLabel}
          sublabel={t(isMonth ? 'kpi.trendingType.sub.month' : 'kpi.trendingType.sub')}
          accent="#FFC72C"
          icon={<TrendUpIcon className="w-5 h-5" />}
          delay={0.15}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <div className="lg:col-span-1">
          <RiskPieChart data={data.riskDistribution} window={window} />
        </div>
        <div className="lg:col-span-2">
          <WeeklyLineChart data={data.weeklyIncidents} window={window} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TypeBarChart data={data.typeBreakdown} window={window} selectedType={selectedType} />
        </div>
        <div className="lg:col-span-1">
          <RiskRadarChart data={data.riskRadar} window={window} />
        </div>
      </div>

      <div className="mt-auto pt-8 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.2em] text-gray-600">
        <ScanIcon className="w-3 h-3" />
        {status === 'live' ? t('dashboard.footer.realtime') : t('dashboard.footer.polling')}
      </div>
    </div>
  );
};

export default Dashboard;
