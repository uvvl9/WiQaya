import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Page } from '../types';
import {
  ArrowRightIcon,
  BarChart2Icon,
  BookIcon,
  BoltIcon,
  BrainIcon,
  ChevronDownIcon,
  DashboardIcon,
  DatabaseIcon,
  FlagIcon,
  GithubIcon,
  ImageIcon,
  ScanIcon,
  ShieldIcon,
  TagIcon,
  UsersIcon,
} from '../constants';
import { useLocale } from '../lib/LocaleContext';
import { TranslationKey } from '../lib/translations';
import { supabase } from '../lib/supabase';

function formatCompact(n: number | null): string {
  if (n === null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

// ── Type/Risk mappings ────────────────────────────────────────────────────────
const RISK_ID_TO_LEVEL: Record<number, { label: string; color: string }> = {
  2: { label: 'LOW',    color: '#10B981' },
  3: { label: 'MEDIUM', color: '#F59E0B' },
  4: { label: 'HIGH',   color: '#DC2626' },
};

const TYPE_ID_TO_NAME: Record<number, string> = {
  1: 'Violence',
  2: 'Harassment',
  3: 'Hate',
  4: 'Sexual',
  5: 'Self-Harm',
};

interface Props {
  onNavigate: (page: Page) => void;
}

// ── Live Feed sub-component ───────────────────────────────────────────────────
interface FeedItem {
  uid: number;
  level: string;
  levelColor: string;
  type: string;
  postId: string;
  seconds: number;
}

const LiveFeed: React.FC = () => {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const allRef = useRef<FeedItem[]>([]);
  const cursorRef = useRef(5);

  useEffect(() => {
    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    supabase
      .from('post')
      .select('post_id, overall_risk_id, analyzed_at, post_content_type(type_id)')
      .neq('overall_risk_id', 1)
      .not('overall_risk_id', 'is', null)
      .order('analyzed_at', { ascending: false })
      .limit(10)
      .then(({ data }) => {
        if (cancelled || !data || data.length === 0) {
          setLoading(false);
          return;
        }
        const now = Date.now();
        const mapped: FeedItem[] = data.map((row: any, i: number) => {
          const riskId = row.overall_risk_id as number;
          const risk = RISK_ID_TO_LEVEL[riskId] ?? { label: 'LOW', color: '#10B981' };
          const typeIds: number[] = Array.isArray(row.post_content_type)
            ? row.post_content_type.map((r: any) => r.type_id)
            : row.post_content_type
            ? [row.post_content_type.type_id]
            : [];
          const typeName = typeIds.length > 0 ? (TYPE_ID_TO_NAME[typeIds[0]] ?? 'Unknown') : 'Unknown';
          const ts: string = row.analyzed_at ?? '';
          const analyzedAt = ts
            ? new Date(/z$|[+-]\d{2}:?\d{2}$/i.test(ts) ? ts : ts + 'Z').getTime()
            : now;
          const seconds = Math.floor((now - analyzedAt) / 1000);
          return {
            uid: i,
            level: risk.label,
            levelColor: risk.color,
            type: typeName,
            postId: String(row.post_id).slice(0, 10),
            seconds,
          };
        });

        allRef.current = mapped;
        setItems(mapped.slice(0, 5));
        setLoading(false);

        // Cycle remaining items every 3.2s
        intervalId = setInterval(() => {
          if (cancelled) return;
          const pool = allRef.current;
          if (pool.length <= 5) return;
          const next = pool[cursorRef.current % pool.length];
          cursorRef.current++;
          setItems((prev) => [
            { ...next, uid: Date.now() },
            ...prev.slice(0, 4),
          ]);
        }, 3200);
      });

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  const fmt = (secs: number) => {
    if (secs < 60)   return 'just now';
    if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
    if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
    return `${Math.floor(secs / 86400)}d ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-600 text-sm font-mono">
        <ScanIcon className="w-4 h-4 animate-spin mr-2" />
        Loading…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-600 text-sm font-mono">
        No detections yet
      </div>
    );
  }

  return (
    <div className="space-y-2 overflow-hidden" style={{ minHeight: 260 }}>
      <AnimatePresence mode="popLayout">
        {items.map((item) => (
          <motion.div
            key={item.uid}
            layout
            initial={{ opacity: 0, y: -24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-3 glass-card rounded-xl px-4 py-3 font-mono text-sm"
          >
            <span className="relative flex h-2 w-2 flex-shrink-0">
              <span
                className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping"
                style={{ background: item.levelColor }}
              />
              <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: item.levelColor }} />
            </span>
            <span
              className="text-[11px] font-bold px-2 py-0.5 rounded flex-shrink-0"
              style={{ background: `${item.levelColor}20`, color: item.levelColor }}
            >
              {item.level}
            </span>
            <span className="text-gray-300 flex-1 truncate">{item.type} content flagged</span>
            <span className="text-gray-600 text-[10px] flex-shrink-0">#{item.postId}</span>
            <span className="text-gray-500 text-[10px] flex-shrink-0 w-16 text-end">{fmt(item.seconds)}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// ── FAQ sub-component ─────────────────────────────────────────────────────────
const FAQ: React.FC<{ t: (k: TranslationKey) => string }> = ({ t }) => {
  const [open, setOpen] = useState<number | null>(null);
  const items: [TranslationKey, TranslationKey][] = [
    ['landing.faq.q1', 'landing.faq.a1'],
    ['landing.faq.q2', 'landing.faq.a2'],
    ['landing.faq.q3', 'landing.faq.a3'],
    ['landing.faq.q4', 'landing.faq.a4'],
    ['landing.faq.q5', 'landing.faq.a5'],
  ];
  return (
    <div className="space-y-2">
      {items.map(([qKey, aKey], i) => (
        <div key={qKey} className="glass-card rounded-2xl overflow-hidden">
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between px-6 py-4 text-start gap-4"
          >
            <span className="text-sm font-semibold text-white">{t(qKey)}</span>
            <ChevronDownIcon
              className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-300 ${open === i ? 'rotate-180' : ''}`}
            />
          </button>
          <AnimatePresence>
            {open === i && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: 'auto' }}
                exit={{ height: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <p className="px-6 pb-5 text-sm text-gray-400 leading-relaxed border-t border-white/5 pt-4">
                  {t(aKey)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
};

// ── Main LandingPage ──────────────────────────────────────────────────────────
const LandingPage: React.FC<Props> = ({ onNavigate }) => {
  const { t, dir } = useLocale();
  const isRtl = dir === 'rtl';

  const [totalScanned, setTotalScanned] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    supabase
      .from('post')
      .select('*', { count: 'exact', head: true })
      .then(({ count }) => {
        if (!cancelled) setTotalScanned(count ?? 0);
      });
    return () => { cancelled = true; };
  }, []);

  const pipelineSteps: { titleKey: TranslationKey; descKey: TranslationKey; icon: React.ReactNode; color: string }[] = [
    { titleKey: 'landing.pipeline.step.x.title',    descKey: 'landing.pipeline.step.x.desc',    icon: <FlagIcon className="w-6 h-6" />,      color: '#1DA1F2' },
    { titleKey: 'landing.pipeline.step.ai.title',   descKey: 'landing.pipeline.step.ai.desc',   icon: <BrainIcon className="w-6 h-6" />,     color: '#00A99D' },
    { titleKey: 'landing.pipeline.step.db.title',   descKey: 'landing.pipeline.step.db.desc',   icon: <DatabaseIcon className="w-6 h-6" />,  color: '#3ECF8E' },
    { titleKey: 'landing.pipeline.step.dash.title', descKey: 'landing.pipeline.step.dash.desc', icon: <DashboardIcon className="w-6 h-6" />, color: '#FFC72C' },
  ];

  const stats: { valueKey?: TranslationKey; value?: string; labelKey: TranslationKey }[] = [
    { value: formatCompact(totalScanned), labelKey: 'landing.stats.scanned' },
    { value: '4',                         labelKey: 'landing.stats.severity' },
    { value: '5',                         labelKey: 'landing.stats.types' },
    { valueKey: 'landing.stats.pollingValue', labelKey: 'landing.stats.polling' },
  ];

  const features: { titleKey: TranslationKey; descKey: TranslationKey; Icon: React.FC<{ className?: string }>; color: string }[] = [
    { titleKey: 'landing.features.f1.title', descKey: 'landing.features.f1.desc', Icon: BoltIcon,      color: '#1DA1F2' },
    { titleKey: 'landing.features.f2.title', descKey: 'landing.features.f2.desc', Icon: BrainIcon,     color: '#00A99D' },
    { titleKey: 'landing.features.f3.title', descKey: 'landing.features.f3.desc', Icon: ImageIcon,     color: '#A855F7' },
    { titleKey: 'landing.features.f4.title', descKey: 'landing.features.f4.desc', Icon: ShieldIcon,    color: '#DC2626' },
    { titleKey: 'landing.features.f5.title', descKey: 'landing.features.f5.desc', Icon: TagIcon,       color: '#F59E0B' },
    { titleKey: 'landing.features.f6.title', descKey: 'landing.features.f6.desc', Icon: DashboardIcon, color: '#FFC72C' },
    { titleKey: 'landing.features.f7.title', descKey: 'landing.features.f7.desc', Icon: BarChart2Icon, color: '#3B82F6' },
    { titleKey: 'landing.features.f8.title', descKey: 'landing.features.f8.desc', Icon: UsersIcon,     color: '#10B981' },
  ];

  const team: { nameKey: TranslationKey; roleKey: TranslationKey; bioKey: TranslationKey; initials: string; gradient: string; github: string }[] = [
    { nameKey: 'landing.team.m1.name', roleKey: 'landing.team.m1.role', bioKey: 'landing.team.m1.bio', initials: 'AA', gradient: 'from-[#00A99D] to-[#003366]', github: 'https://github.com/uvvl9' },
    { nameKey: 'landing.team.m2.name', roleKey: 'landing.team.m2.role', bioKey: 'landing.team.m2.bio', initials: 'YA', gradient: 'from-[#3B82F6] to-[#7C3AED]', github: 'https://github.com/yznh102' },
    { nameKey: 'landing.team.m3.name', roleKey: 'landing.team.m3.role', bioKey: 'landing.team.m3.bio', initials: 'AM', gradient: 'from-[#F59E0B] to-[#DC2626]', github: 'https://github.com/AbdulhameedMakhdum' },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 mesh-bg pointer-events-none" />
      <div className="absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-[color:var(--color-brand-secondary)]/10 blur-3xl animate-float-blob pointer-events-none" />
      <div className="absolute top-40 -right-24 w-[28rem] h-[28rem] rounded-full bg-[color:var(--color-brand-primary)]/20 blur-3xl animate-float-blob pointer-events-none" style={{ animationDelay: '4s' }} />

      {/* ── HERO ─────────────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 pt-10 pb-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-xs font-medium text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-brand-secondary)]/30"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[color:var(--color-brand-secondary)] opacity-75 animate-ping" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[color:var(--color-brand-secondary)]" />
          </span>
          {t('landing.badge')}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mt-6 text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-[1.05]"
        >
          {t('landing.hero.line1')}
          <br />
          <span className="gradient-text glow-text">{t('landing.hero.line2')}</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 max-w-2xl mx-auto text-lg text-gray-400 leading-relaxed"
        >
          {t('landing.hero.description')}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3"
        >
          <button
            onClick={() => onNavigate('Dashboard')}
            className="group inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[color:var(--color-brand-secondary)] text-[color:var(--color-bg-dark)] font-semibold shadow-lg shadow-[color:var(--color-brand-secondary)]/30 hover:shadow-xl hover:shadow-[color:var(--color-brand-secondary)]/40 hover:-translate-y-0.5 transition-all"
          >
            <DashboardIcon className="w-5 h-5" />
            {t('landing.cta.openDashboard')}
            <ArrowRightIcon className={`w-4 h-4 group-hover:translate-x-0.5 transition-transform ${isRtl ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={() => onNavigate('Guideline')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl glass-card text-white font-semibold hover:bg-white/5 hover:-translate-y-0.5 transition-all"
          >
            <BookIcon className="w-5 h-5" />
            {t('landing.cta.readGuidelines')}
          </button>
        </motion.div>
      </section>

      {/* ── PIPELINE ──────────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold">
            {t('landing.pipeline.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mt-2">{t('landing.pipeline.title')}</h2>
        </div>
        <div className="glass-card rounded-3xl p-8 grid grid-cols-1 md:grid-cols-4 gap-6">
          {pipelineSteps.map((step, i) => (
            <div key={step.titleKey} className="relative">
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3" style={{ background: `${step.color}1a`, color: step.color }}>
                  {step.icon}
                </div>
                <h3 className="text-white font-semibold">{t(step.titleKey)}</h3>
                <p className="text-xs text-gray-400 mt-1">{t(step.descKey)}</p>
              </div>
              {i < pipelineSteps.length - 1 && (
                <div className={`hidden md:block absolute top-7 ${isRtl ? '-left-4' : '-right-4'} text-gray-600`}>
                  <ArrowRightIcon className={`w-5 h-5 ${isRtl ? 'rotate-180' : ''}`} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── LIVE STATS 4-CARDS ────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div key={s.labelKey} className="glass-card rounded-2xl p-6 text-center">
              <p className="text-3xl sm:text-4xl font-bold gradient-text">
                {s.valueKey ? t(s.valueKey) : s.value}
              </p>
              <p className="text-xs uppercase tracking-[0.15em] text-gray-400 mt-2">{t(s.labelKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── ABOUT ─────────────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
              {t('landing.about.label')}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-5 leading-tight">
              {t('landing.about.title')}
            </h2>
            <p className="text-gray-400 leading-relaxed mb-4">{t('landing.about.body1')}</p>
            <p className="text-gray-400 leading-relaxed">{t('landing.about.body2')}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="grid grid-cols-3 gap-4"
          >
            {(
              [
                ['landing.about.h1.value', 'landing.about.h1.label', '#1DA1F2'] as const,
                ['landing.about.h2.value', 'landing.about.h2.label', '#00A99D'] as const,
                ['landing.about.h3.value', 'landing.about.h3.label', '#FFC72C'] as const,
              ]
            ).map(([vKey, lKey, color]) => (
              <div key={lKey} className="glass-card rounded-2xl p-5 text-center relative overflow-hidden">
                <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ background: `radial-gradient(circle at 50% 0%, ${color}, transparent 70%)` }} />
                <p className="text-xl font-black" style={{ color }}>{t(vKey)}</p>
                <p className="text-[10px] text-gray-400 mt-1 leading-tight">{t(lKey)}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── FEATURES ──────────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('landing.features.label')}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">{t('landing.features.title')}</h2>
          <p className="text-gray-400 mt-3 max-w-xl mx-auto">{t('landing.features.subtitle')}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.titleKey}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
              className="glass-card rounded-2xl p-5 group hover:-translate-y-1 transition-all relative overflow-hidden"
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-[0.06] transition-opacity pointer-events-none" style={{ background: `radial-gradient(circle at 0 0, ${f.color}, transparent 60%)` }} />
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: `${f.color}18`, color: f.color }}>
                <f.Icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-white mb-1.5">{t(f.titleKey)}</h3>
              <p className="text-xs text-gray-400 leading-relaxed">{t(f.descKey)}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── LIVE THREAT FEED ──────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="grid md:grid-cols-2 gap-12 items-start">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
              {t('landing.feed.label')}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">{t('landing.feed.title')}</h2>
            <p className="text-gray-400 leading-relaxed mb-6">{t('landing.feed.subtitle')}</p>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              {t('landing.feed.note')}
            </div>
          </div>
          <div className="glass-card rounded-3xl p-5">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-gray-500">wiqaya-threat-monitor</span>
              <span className="flex items-center gap-1.5 text-[10px] font-bold bg-emerald-500/15 text-emerald-400 px-2.5 py-1 rounded-full ring-1 ring-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {t('landing.feed.live')}
              </span>
            </div>
            <LiveFeed />
          </div>
        </div>
      </section>

      {/* ── TEAM ──────────────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('landing.team.label')}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">{t('landing.team.title')}</h2>
          <p className="text-gray-400 mt-3">{t('landing.team.subtitle')}</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-6">
          {team.map((m, i) => (
            <motion.a
              key={m.nameKey}
              href={m.github}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              className="glass-card rounded-3xl p-6 text-center group hover:-translate-y-1 transition-all block cursor-pointer"
            >
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${m.gradient} flex items-center justify-center text-white text-xl font-black mx-auto mb-4 shadow-lg`}>
                {m.initials}
              </div>
              <h3 className="text-base font-bold text-white">{t(m.nameKey)}</h3>
              <p className="text-xs text-[color:var(--color-brand-secondary)] font-semibold mt-0.5 mb-3">{t(m.roleKey)}</p>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">{t(m.bioKey)}</p>
              <div className="flex items-center justify-center gap-1.5 text-gray-600 group-hover:text-gray-300 transition-colors">
                <GithubIcon className="w-3.5 h-3.5" />
                <span className="text-xs">GitHub</span>
              </div>
            </motion.a>
          ))}
        </div>
      </section>

      {/* ── EXPLORE ───────────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 py-16 border-t border-white/5">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold">
            {t('landing.explore.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mt-2">{t('landing.explore.title')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            onClick={() => onNavigate('Dashboard')}
            className="group relative text-start glass-card rounded-3xl p-8 overflow-hidden hover:-translate-y-1 transition-all"
          >
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[color:var(--color-brand-secondary)]/20 blur-3xl group-hover:bg-[color:var(--color-brand-secondary)]/35 transition-colors" />
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-[color:var(--color-brand-secondary)]/20 text-[color:var(--color-brand-secondary)] flex items-center justify-center mb-5">
                <DashboardIcon className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold text-white">{t('landing.explore.dashboard.title')}</h3>
              <p className="text-sm text-gray-400 mt-2 max-w-sm">{t('landing.explore.dashboard.desc')}</p>
              <div className="mt-6 inline-flex items-center gap-2 text-[color:var(--color-brand-secondary)] font-semibold">
                {t('landing.explore.dashboard.cta')}
                <ArrowRightIcon className={`w-4 h-4 group-hover:translate-x-0.5 transition-transform ${isRtl ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </button>
          <button
            onClick={() => onNavigate('Guideline')}
            className="group relative text-start glass-card rounded-3xl p-8 overflow-hidden hover:-translate-y-1 transition-all"
          >
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[color:var(--color-brand-accent)]/20 blur-3xl group-hover:bg-[color:var(--color-brand-accent)]/35 transition-colors" />
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-[color:var(--color-brand-accent)]/20 text-[color:var(--color-brand-accent)] flex items-center justify-center mb-5">
                <BookIcon className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold text-white">{t('landing.explore.guideline.title')}</h3>
              <p className="text-sm text-gray-400 mt-2 max-w-sm">{t('landing.explore.guideline.desc')}</p>
              <div className="mt-6 inline-flex items-center gap-2 text-[color:var(--color-brand-accent)] font-semibold">
                {t('landing.explore.guideline.cta')}
                <ArrowRightIcon className={`w-4 h-4 group-hover:translate-x-0.5 transition-transform ${isRtl ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────────── */}
      <section className="relative max-w-3xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('landing.faq.label')}
          </p>
          <h2 className="text-3xl font-bold text-white">{t('landing.faq.title')}</h2>
        </div>
        <FAQ t={t} />
      </section>
    </div>
  );
};

export default LandingPage;
