import React from 'react';
import { motion } from 'motion/react';
import { Page } from '../types';
import { BookIcon, DashboardIcon, GithubIcon } from '../constants';
import { useLocale } from '../lib/LocaleContext';
import { TranslationKey } from '../lib/translations';

interface Props {
  onNavigate: (page: Page) => void;
}

// ── Tech stack data ───────────────────────────────────────────────────────────
const TECH_STACK = [
  {
    category: 'AI / ML',
    color: '#00A99D',
    items: [
      { name: 'Custom Arabic NLP Model', desc: 'Fine-tuned for Arabic harmful content severity and type classification' },
      { name: 'Vision Language Model',   desc: 'Analyzes images for harmful visual content detection via OpenRouter' },
      { name: 'PyTorch',                 desc: 'Deep learning framework for model training and inference' },
      { name: 'HuggingFace',             desc: 'Model hub and training pipeline tooling' },
    ],
  },
  {
    category: 'Backend & Data',
    color: '#3B82F6',
    items: [
      { name: 'FastAPI',   desc: 'Text analysis REST API' },
      { name: 'Flask',     desc: 'Image analysis REST API' },
      { name: 'Supabase',  desc: 'PostgreSQL + realtime subscriptions' },
      { name: 'n8n',       desc: 'Workflow automation pipeline' },
      { name: 'Docker',    desc: 'Containerized deployments' },
    ],
  },
  {
    category: 'Frontend',
    color: '#FFC72C',
    items: [
      { name: 'React + TypeScript', desc: 'Component-based UI with type safety' },
      { name: 'Vite',               desc: 'Fast build tooling' },
      { name: 'Tailwind CSS',       desc: 'Utility-first styling' },
      { name: 'Recharts',           desc: 'Data visualization library' },
      { name: 'Framer Motion',      desc: 'Animation library' },
    ],
  },
];

const TEAM = [
  { initials: 'AA', gradient: 'from-[#00A99D] to-[#003366]', github: 'https://github.com/uvvl9', nameKey: 'landing.team.m1.name' as TranslationKey, roleKey: 'landing.team.m1.role' as TranslationKey, bioKey: 'landing.team.m1.bio' as TranslationKey },
  { initials: 'YA', gradient: 'from-[#3B82F6] to-[#7C3AED]', github: 'https://github.com/yznh102', nameKey: 'landing.team.m2.name' as TranslationKey, roleKey: 'landing.team.m2.role' as TranslationKey, bioKey: 'landing.team.m2.bio' as TranslationKey },
  { initials: 'AM', gradient: 'from-[#F59E0B] to-[#DC2626]', github: 'https://github.com/AbdulhameedMakhdum', nameKey: 'landing.team.m3.name' as TranslationKey, roleKey: 'landing.team.m3.role' as TranslationKey, bioKey: 'landing.team.m3.bio' as TranslationKey },
];

const PIPELINE_STEPS: TranslationKey[] = [
  'about.solution.step1', 'about.solution.step2',
  'about.solution.step3', 'about.solution.step4',
];

const STEP_COLORS = ['#1DA1F2', '#00A99D', '#A855F7', '#FFC72C'];

// ── Component ─────────────────────────────────────────────────────────────────
const About: React.FC<Props> = ({ onNavigate }) => {
  const { t } = useLocale();

  return (
    <div className="min-h-screen">

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-[28rem] h-96 rounded-full bg-[color:var(--color-brand-secondary)]/10 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-[#FFC72C]/8 blur-3xl" />
        </div>
        <div className="relative max-w-5xl mx-auto px-6 py-16">
          <div className="mb-6">
            <div className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-1">
              {t('about.label')}
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight">
              {t('about.hero.title')}
            </h1>
          </div>
          <p className="text-gray-400 text-lg leading-relaxed max-w-2xl">
            {t('about.hero.subtitle')}
          </p>
          <div className="mt-8 flex gap-3">
            <button
              onClick={() => onNavigate('Dashboard')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[color:var(--color-brand-secondary)] text-[color:var(--color-bg-dark)] font-semibold text-sm hover:-translate-y-0.5 transition-all shadow-lg shadow-[color:var(--color-brand-secondary)]/25"
            >
              <DashboardIcon className="w-4 h-4" />
              {t('landing.cta.openDashboard')}
            </button>
            <button
              onClick={() => onNavigate('Guideline')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl glass-card text-white font-semibold text-sm hover:bg-white/5 hover:-translate-y-0.5 transition-all"
            >
              <BookIcon className="w-4 h-4" />
              {t('landing.cta.readGuidelines')}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12 space-y-24 pb-16">

        {/* ── Mission ─────────────────────────────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('about.mission.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mb-5">{t('about.mission.title')}</h2>
          <div className="glass-card rounded-3xl p-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-[color:var(--color-brand-secondary)]/5 via-transparent to-transparent pointer-events-none" />
            <p className="text-gray-300 leading-relaxed text-lg relative">{t('about.mission.body')}</p>
          </div>
        </motion.section>

        {/* ── The Problem ─────────────────────────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('about.problem.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mb-5">{t('about.problem.title')}</h2>
          <div className="grid md:grid-cols-2 gap-10 items-start">
            <div className="space-y-4 text-gray-400 leading-relaxed">
              <p>{t('about.problem.body1')}</p>
              <p>{t('about.problem.body2')}</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ['400M+',   t('landing.about.h1.label'), '#1DA1F2'],
                  ['5',       t('landing.counters.c4.label'), '#DC2626'],
                  ['< 5 min', t('landing.about.h3.label'), '#10B981'],
                ] as [string, string, string][]
              ).map(([val, label, color]) => (
                <div key={label} className="glass-card rounded-2xl p-5 text-center relative overflow-hidden">
                  <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ background: `radial-gradient(circle at 50% 0%, ${color}, transparent 70%)` }} />
                  <p className="text-xl font-black" style={{ color }}>{val}</p>
                  <p className="text-[10px] text-gray-400 mt-1 leading-tight">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* ── Our Solution ────────────────────────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('about.solution.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mb-6">{t('about.solution.title')}</h2>
          <div className="space-y-3">
            {PIPELINE_STEPS.map((key, i) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex gap-4"
              >
                <div className="flex flex-col items-center flex-shrink-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[11px] font-bold font-mono text-white flex-shrink-0"
                    style={{ background: `${STEP_COLORS[i]}25`, color: STEP_COLORS[i] }}
                  >
                    0{i + 1}
                  </div>
                  {i < PIPELINE_STEPS.length - 1 && (
                    <div className="w-px flex-1 mt-1 min-h-[1.5rem]" style={{ background: `linear-gradient(to bottom, ${STEP_COLORS[i]}40, transparent)` }} />
                  )}
                </div>
                <div className="glass-card rounded-xl p-4 flex-1 mb-1">
                  <p className="text-sm text-gray-300 leading-relaxed">{t(key)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* ── Technologies ────────────────────────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('about.tech.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mb-8">{t('about.tech.title')}</h2>
          <div className="space-y-8">
            {TECH_STACK.map((group) => (
              <div key={group.category}>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2 h-2 rounded-full" style={{ background: group.color }} />
                  <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: group.color }}>
                    {group.category}
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {group.items.map((tech) => (
                    <div
                      key={tech.name}
                      className="glass-card rounded-xl p-4 flex items-start gap-3 hover:-translate-y-0.5 transition-all"
                    >
                      <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ background: group.color }} />
                      <div>
                        <p className="text-sm font-semibold text-white">{tech.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{tech.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ── Team ────────────────────────────────────────────────────────────── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold mb-3">
            {t('landing.team.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mb-3">{t('landing.team.title')}</h2>
          <p className="text-gray-400 mb-8">{t('landing.team.subtitle')}</p>
          <div className="grid sm:grid-cols-3 gap-6">
            {TEAM.map((m, i) => (
              <motion.a
                key={m.nameKey}
                href={m.github}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
                className="glass-card rounded-3xl p-6 text-center hover:-translate-y-1 transition-all block group cursor-pointer"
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
        </motion.section>

      </div>
    </div>
  );
};

export default About;
