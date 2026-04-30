import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useDashboardData } from '../lib/useDashboardData';
import { useLocale } from '../lib/LocaleContext';
import { TranslationKey } from '../lib/translations';
import { ContentType } from '../types';
import { TYPE_COLORS } from '../constants';

type CategoryGuide = {
  type: ContentType;
  headlineKey: TranslationKey;
  descriptionKey: TranslationKey;
  warningKeys: TranslationKey[];
  actionKeys: TranslationKey[];
  exampleKeys: TranslationKey[];
  helplineLabelKey: TranslationKey;
  helplineNumber: string;
};

const CATEGORY_GUIDES: CategoryGuide[] = [
  {
    type: 'Violence',
    headlineKey: 'guide.violence.headline',
    descriptionKey: 'guide.violence.description',
    warningKeys: ['guide.violence.warning1', 'guide.violence.warning2', 'guide.violence.warning3'],
    actionKeys: ['guide.violence.action1', 'guide.violence.action2', 'guide.violence.action3'],
    exampleKeys: ['guide.violence.example1', 'guide.violence.example2', 'guide.violence.example3'],
    helplineLabelKey: 'guide.violence.helpline.label',
    helplineNumber: '911',
  },
  {
    type: 'Harassment',
    headlineKey: 'guide.harassment.headline',
    descriptionKey: 'guide.harassment.description',
    warningKeys: ['guide.harassment.warning1', 'guide.harassment.warning2', 'guide.harassment.warning3'],
    actionKeys: ['guide.harassment.action1', 'guide.harassment.action2', 'guide.harassment.action3'],
    exampleKeys: ['guide.harassment.example1', 'guide.harassment.example2', 'guide.harassment.example3'],
    helplineLabelKey: 'guide.harassment.helpline.label',
    helplineNumber: '19911',
  },
  {
    type: 'Hate',
    headlineKey: 'guide.hate.headline',
    descriptionKey: 'guide.hate.description',
    warningKeys: ['guide.hate.warning1', 'guide.hate.warning2', 'guide.hate.warning3'],
    actionKeys: ['guide.hate.action1', 'guide.hate.action2', 'guide.hate.action3'],
    exampleKeys: ['guide.hate.example1', 'guide.hate.example2', 'guide.hate.example3'],
    helplineLabelKey: 'guide.hate.helpline.label',
    helplineNumber: '911',
  },
  {
    type: 'Sexual',
    headlineKey: 'guide.sexual.headline',
    descriptionKey: 'guide.sexual.description',
    warningKeys: ['guide.sexual.warning1', 'guide.sexual.warning2', 'guide.sexual.warning3'],
    actionKeys: ['guide.sexual.action1', 'guide.sexual.action2', 'guide.sexual.action3'],
    exampleKeys: ['guide.sexual.example1', 'guide.sexual.example2', 'guide.sexual.example3'],
    helplineLabelKey: 'guide.sexual.helpline.label',
    helplineNumber: '116111',
  },
  {
    type: 'Selfharm',
    headlineKey: 'guide.selfharm.headline',
    descriptionKey: 'guide.selfharm.description',
    warningKeys: ['guide.selfharm.warning1', 'guide.selfharm.warning2', 'guide.selfharm.warning3'],
    actionKeys: ['guide.selfharm.action1', 'guide.selfharm.action2', 'guide.selfharm.action3'],
    exampleKeys: ['guide.selfharm.example1', 'guide.selfharm.example2', 'guide.selfharm.example3'],
    helplineLabelKey: 'guide.selfharm.helpline.label',
    helplineNumber: '920033360',
  },
];

const CATEGORY_BY_TYPE = Object.fromEntries(
  CATEGORY_GUIDES.map((g) => [g.type, g])
) as Record<ContentType, CategoryGuide>;

const Guideline: React.FC = () => {
  const { data, loading } = useDashboardData();
  const { t } = useLocale();
  const [copied, setCopied] = useState<string | null>(null);

  const trending = data?.kpis.trendingType ?? null;
  const harmfulPercent = data?.kpis.harmfulPercentWeek ?? 0;
  const totalScanned = data?.kpis.totalScanned ?? 0;

  const spikes = useMemo(() => {
    if (!data) return [] as { type: ContentType; delta: number; pct: number }[];
    return data.riskRadar
      .map((r) => {
        const delta = r.current - r.previous;
        const pct = r.previous > 0 ? Math.round((delta / r.previous) * 100) : delta > 0 ? 100 : 0;
        return { type: r.type, delta, pct };
      })
      .filter((s) => s.delta > 0 && s.pct >= 30)
      .sort((a, b) => b.pct - a.pct);
  }, [data]);

  const typeCountThisWeek = useMemo(() => {
    const m = new Map<ContentType, number>();
    data?.typeBreakdown.forEach((tc) => m.set(tc.name, tc.count));
    return m;
  }, [data]);

  const levelFor = (count: number): { key: 'low' | 'medium' | 'high'; color: string } => {
    if (count >= 20) return { key: 'high', color: 'var(--color-risk-high)' };
    if (count >= 5) return { key: 'medium', color: 'var(--color-risk-medium)' };
    return { key: 'low', color: 'var(--color-risk-low)' };
  };

  const trendingLabel = trending ? t(`type.${trending}` as TranslationKey) : '';

  const shareables = [
    {
      id: 'harmful-week',
      hint: t('guideline.share.hint.percent', { pct: harmfulPercent }),
      text: t('guideline.share.text.percent', { pct: harmfulPercent }),
    },
    {
      id: 'trending-type',
      hint: trending
        ? t('guideline.share.hint.focus', { type: trendingLabel })
        : t('guideline.share.hint.general'),
      text: trending
        ? t('guideline.share.text.focus', { type: trendingLabel })
        : t('guideline.share.text.general'),
    },
    {
      id: 'total-scanned',
      hint: t('guideline.share.hint.scanned', { count: totalScanned.toLocaleString() }),
      text: t('guideline.share.text.scanned', { count: totalScanned.toLocaleString() }),
    },
  ];

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.setTimeout(() => setCopied((c) => (c === id ? null : c)), 1800);
    } catch {
      /* clipboard might be blocked in insecure contexts — silently ignore */
    }
  };

  const trendingGuide = trending ? CATEGORY_BY_TYPE[trending] : null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-10"
      >
        <div className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
          {t('guideline.label')}
        </div>
        <h1 className="text-4xl font-bold text-white mb-3">{t('guideline.title')}</h1>
        <p className="text-gray-400 max-w-2xl leading-relaxed">{t('guideline.subtitle')}</p>
      </motion.div>

      {spikes.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8 rounded-2xl border border-[color:var(--color-risk-high)]/40 bg-[color:var(--color-risk-high)]/10 px-5 py-4 flex items-start gap-3"
        >
          <div className="mt-0.5 text-xl">⚠</div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-white mb-1">{t('guideline.alert.title')}</div>
            <div className="text-xs text-gray-300 leading-relaxed">
              {spikes.slice(0, 2).map((s, i) => (
                <span key={s.type}>
                  {i > 0 && ' · '}
                  <span className="font-semibold" style={{ color: TYPE_COLORS[s.type] }}>
                    {t(`type.${s.type}` as TranslationKey)}
                  </span>{' '}
                  {t('guideline.alert.up')} {s.pct}% {t('guideline.alert.vsLastWeek')}
                </span>
              ))}
              . {t('guideline.alert.scroll')}
            </div>
          </div>
        </motion.div>
      )}

      {trendingGuide && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="glass-card rounded-3xl p-8 mb-10 relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${TYPE_COLORS[trendingGuide.type]}18, transparent 60%)`,
          }}
        >
          <div
            className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl opacity-20 -z-10"
            style={{ background: TYPE_COLORS[trendingGuide.type] }}
          />
          <div className="text-xs uppercase tracking-[0.2em] font-semibold text-gray-400 mb-3">
            {t('guideline.focus.label')}
          </div>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-3xl font-bold text-white">
                {t(trendingGuide.headlineKey)}
              </h2>
            </div>
            <div className="text-end">
              <div
                className="text-4xl font-bold tabular-nums leading-none"
                style={{ color: TYPE_COLORS[trendingGuide.type] }}
              >
                {typeCountThisWeek.get(trendingGuide.type) ?? 0}
              </div>
              {(() => {
                const focusLevel = levelFor(typeCountThisWeek.get(trendingGuide.type) ?? 0);
                return (
                  <div
                    className="inline-block text-[11px] uppercase tracking-[0.2em] font-semibold mt-2 px-2 py-0.5 rounded border"
                    style={{
                      color: focusLevel.color,
                      borderColor: focusLevel.color,
                    }}
                  >
                    {t(`chart.risk.legend.${focusLevel.key}` as TranslationKey)}
                  </div>
                );
              })()}
              <div className="text-xs uppercase tracking-wider text-gray-500 mt-0.5">
                {t('guideline.focus.reports')}
              </div>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gray-500 mb-2">
                {t('guideline.section.warnings')}
              </div>
              <ul className="space-y-1.5 text-sm text-gray-300">
                {trendingGuide.warningKeys.map((k) => (
                  <li key={k} className="flex gap-2">
                    <span className="text-gray-600">•</span>
                    <span>{t(k)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gray-500 mb-2">
                {t('guideline.section.actions')}
              </div>
              <ul className="space-y-1.5 text-sm text-gray-300">
                {trendingGuide.actionKeys.map((k) => (
                  <li key={k} className="flex gap-2">
                    <span style={{ color: TYPE_COLORS[trendingGuide.type] }}>→</span>
                    <span>{t(k)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 text-xs text-gray-300">
            <span className="text-gray-500">{t('guideline.section.helpline')}</span>
            <span className="font-semibold text-white">{t(trendingGuide.helplineLabelKey)}</span>
            <span className="font-semibold text-[color:var(--color-brand-secondary)]">
              {trendingGuide.helplineNumber}
            </span>
          </div>
        </motion.section>
      )}

      <section className="mb-12">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-xl font-bold text-white">{t('guideline.allCategories')}</h2>
          <div className="text-xs text-gray-500">{t('guideline.countsNote')}</div>
        </div>
        <div className="grid md:grid-cols-2 gap-4 auto-rows-fr">
          {CATEGORY_GUIDES.filter((g) => !trending || g.type !== trending).map((g, idx) => {
            const count = typeCountThisWeek.get(g.type) ?? 0;
            const level = levelFor(count);
            return (
              <motion.div
                key={g.type}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.05 * idx }}
                className="glass-card rounded-2xl p-6 relative transition-all flex flex-col h-full"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div
                      className="inline-block text-[10px] uppercase tracking-[0.2em] font-semibold mb-2 px-2 py-0.5 rounded"
                      style={{
                        background: `${TYPE_COLORS[g.type]}20`,
                        color: TYPE_COLORS[g.type],
                      }}
                    >
                      {t(`type.${g.type}` as TranslationKey)}
                    </div>
                    <h3 className="text-lg font-bold text-white">{t(g.headlineKey)}</h3>
                  </div>
                  <div className="text-end">
                    <div
                      className="text-2xl font-bold tabular-nums leading-none"
                      style={{ color: TYPE_COLORS[g.type] }}
                    >
                      {loading ? '—' : count}
                    </div>
                    {!loading && (
                      <div
                        className="inline-block text-[10px] uppercase tracking-[0.2em] font-semibold mt-2 px-2 py-0.5 rounded border"
                        style={{
                          color: level.color,
                          borderColor: level.color,
                        }}
                      >
                        {t(`chart.risk.legend.${level.key}` as TranslationKey)}
                      </div>
                    )}
                    <div className="text-[10px] uppercase tracking-wider text-gray-500 mt-1">
                      {t('guideline.card.thisWeek')}
                    </div>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 mb-4 flex-1">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gray-500 mb-1.5">
                      {t('guideline.section.warnings')}
                    </div>
                    <ul className="space-y-1 text-xs text-gray-300">
                      {g.warningKeys.map((k) => (
                        <li key={k} className="flex gap-1.5">
                          <span className="text-gray-600">•</span>
                          <span>{t(k)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gray-500 mb-1.5">
                      {t('guideline.section.actions')}
                    </div>
                    <ul className="space-y-1 text-xs text-gray-300">
                      {g.actionKeys.map((k) => (
                        <li key={k} className="flex gap-1.5">
                          <span style={{ color: TYPE_COLORS[g.type] }}>→</span>
                          <span>{t(k)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="mt-auto pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-gray-500">{t(g.helplineLabelKey)}</span>
                  <span className="font-semibold text-[color:var(--color-brand-secondary)]">
                    {g.helplineNumber}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="mb-12">
        <div className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
          {t('guideline.definitions.label')}
        </div>
        <h2 className="text-2xl font-bold text-white mb-6">
          {t('guideline.definitions.title')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 auto-rows-fr">
          {CATEGORY_GUIDES.map((g, idx) => {
            const positionClass =
              idx === 3
                ? 'md:col-start-2 md:col-span-2'
                : idx === 4
                ? 'md:col-start-4 md:col-span-2'
                : 'md:col-span-2';
            return (
              <motion.div
                key={`def-${g.type}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.05 * idx }}
                className={`glass-card rounded-2xl p-6 h-full flex flex-col ${positionClass}`}
              >
                <div
                  className="inline-block text-[10px] uppercase tracking-[0.2em] font-semibold mb-3 px-2 py-0.5 rounded"
                  style={{
                    background: `${TYPE_COLORS[g.type]}20`,
                    color: TYPE_COLORS[g.type],
                  }}
                >
                  {t(`type.${g.type}` as TranslationKey)}
                </div>
                <h3 className="text-lg font-bold text-white mb-3">{t(g.headlineKey)}</h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {t(g.descriptionKey)}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="mb-12">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-xl font-bold text-white">{t('guideline.share.title')}</h2>
          <div className="text-xs text-gray-500">{t('guideline.share.note')}</div>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {shareables.map((s, idx) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05 * idx }}
              className="glass-card rounded-2xl p-5 flex flex-col"
            >
              <div className="text-[10px] uppercase tracking-[0.2em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
                {s.hint}
              </div>
              <div className="text-sm text-gray-200 whitespace-pre-line leading-relaxed flex-1 mb-4">
                {s.text}
              </div>
              <button
                onClick={() => copy(s.id, s.text)}
                className="self-start px-3 py-1.5 rounded-lg text-xs font-semibold text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-brand-secondary)]/40 bg-[color:var(--color-brand-secondary)]/10 hover:bg-[color:var(--color-brand-secondary)]/20 transition-colors"
              >
                {copied === s.id ? t('guideline.share.copied') : t('guideline.share.copy')}
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-white mb-5">{t('guideline.protect.title')}</h2>
        <div className="glass-card rounded-2xl p-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
            <div>
              <div className="text-white font-semibold mb-1.5">
                {t('guideline.protect.report.title')}
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                {t('guideline.protect.report.desc')}
              </p>
            </div>
            <div>
              <div className="text-white font-semibold mb-1.5">
                {t('guideline.protect.block.title')}
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                {t('guideline.protect.block.desc')}
              </p>
            </div>
            <div>
              <div className="text-white font-semibold mb-1.5">
                {t('guideline.protect.filter.title')}
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                {t('guideline.protect.filter.desc')}
              </p>
            </div>
            <div>
              <div className="text-white font-semibold mb-1.5">
                {t('guideline.protect.lock.title')}
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                {t('guideline.protect.lock.desc')}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Guideline;
