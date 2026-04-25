import React from 'react';
import { motion } from 'motion/react';
import { Page } from '../types';
import {
  ArrowRightIcon,
  BookIcon,
  BrainIcon,
  DashboardIcon,
  DatabaseIcon,
  FlagIcon,
  ImageIcon,
  ScanIcon,
  WiqayaLogo,
} from '../constants';
import { useLocale } from '../lib/LocaleContext';
import { TranslationKey } from '../lib/translations';

interface Props {
  onNavigate: (page: Page) => void;
}

const LandingPage: React.FC<Props> = ({ onNavigate }) => {
  const { t, dir } = useLocale();
  const isRtl = dir === 'rtl';

  const pipelineSteps: { titleKey: TranslationKey; descKey: TranslationKey; icon: React.ReactNode; color: string }[] = [
    { titleKey: 'landing.pipeline.step.x.title', descKey: 'landing.pipeline.step.x.desc', icon: <FlagIcon className="w-6 h-6" />, color: '#1DA1F2' },
    { titleKey: 'landing.pipeline.step.ai.title', descKey: 'landing.pipeline.step.ai.desc', icon: <BrainIcon className="w-6 h-6" />, color: '#00A99D' },
    { titleKey: 'landing.pipeline.step.db.title', descKey: 'landing.pipeline.step.db.desc', icon: <DatabaseIcon className="w-6 h-6" />, color: '#3ECF8E' },
    { titleKey: 'landing.pipeline.step.dash.title', descKey: 'landing.pipeline.step.dash.desc', icon: <DashboardIcon className="w-6 h-6" />, color: '#FFC72C' },
  ];

  const stats: { valueKey?: TranslationKey; value?: string; labelKey: TranslationKey }[] = [
    { value: '11.3K', labelKey: 'landing.stats.samples' },
    { value: '4', labelKey: 'landing.stats.severity' },
    { value: '5', labelKey: 'landing.stats.types' },
    { valueKey: 'landing.stats.pollingValue', labelKey: 'landing.stats.polling' },
  ];

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 mesh-bg pointer-events-none" />
      <div className="absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-[color:var(--color-brand-secondary)]/10 blur-3xl animate-float-blob pointer-events-none" />
      <div className="absolute top-40 -right-24 w-[28rem] h-[28rem] rounded-full bg-[color:var(--color-brand-primary)]/20 blur-3xl animate-float-blob pointer-events-none" style={{ animationDelay: '4s' }} />

      <section className="relative max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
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
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
                  style={{ background: `${step.color}1a`, color: step.color }}
                >
                  {step.icon}
                </div>
                <h3 className="text-white font-semibold">{t(step.titleKey)}</h3>
                <p className="text-xs text-gray-400 mt-1">{t(step.descKey)}</p>
              </div>
              {i < pipelineSteps.length - 1 && (
                <div className="hidden md:block absolute top-7 -right-4 text-gray-600">
                  <ArrowRightIcon className={`w-5 h-5 ${isRtl ? 'rotate-180' : ''}`} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="relative max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-[color:var(--color-brand-secondary)] font-semibold">
            {t('landing.models.label')}
          </p>
          <h2 className="text-3xl font-bold text-white mt-2">{t('landing.models.title')}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-[color:var(--color-brand-secondary)]/15 text-[color:var(--color-brand-secondary)] flex items-center justify-center">
                <BrainIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">{t('landing.models.marbert.title')}</h3>
                <p className="text-xs text-gray-400">{t('landing.models.marbert.subtitle')}</p>
              </div>
            </div>
            <ul className="text-sm text-gray-300 space-y-2 list-disc ps-5">
              <li>{t('landing.models.marbert.point1')}</li>
              <li>{t('landing.models.marbert.point2')}</li>
              <li>{t('landing.models.marbert.point3')}</li>
            </ul>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-[color:var(--color-brand-accent)]/15 text-[color:var(--color-brand-accent)] flex items-center justify-center">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">{t('landing.models.qwen.title')}</h3>
                <p className="text-xs text-gray-400">{t('landing.models.qwen.subtitle')}</p>
              </div>
            </div>
            <ul className="text-sm text-gray-300 space-y-2 list-disc ps-5">
              <li>{t('landing.models.qwen.point1')}</li>
              <li>{t('landing.models.qwen.point2')}</li>
              <li>{t('landing.models.qwen.point3')}</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="relative max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div key={s.labelKey} className="glass-card rounded-2xl p-6 text-center">
              <p className="text-3xl sm:text-4xl font-bold gradient-text">
                {s.valueKey ? t(s.valueKey) : s.value}
              </p>
              <p className="text-xs uppercase tracking-[0.15em] text-gray-400 mt-2">
                {t(s.labelKey)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative max-w-6xl mx-auto px-6 py-16">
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
              <p className="text-sm text-gray-400 mt-2 max-w-sm">
                {t('landing.explore.dashboard.desc')}
              </p>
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
              <p className="text-sm text-gray-400 mt-2 max-w-sm">
                {t('landing.explore.guideline.desc')}
              </p>
              <div className="mt-6 inline-flex items-center gap-2 text-[color:var(--color-brand-accent)] font-semibold">
                {t('landing.explore.guideline.cta')}
                <ArrowRightIcon className={`w-4 h-4 group-hover:translate-x-0.5 transition-transform ${isRtl ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </button>
        </div>
      </section>

      <footer className="relative border-t border-[color:var(--color-border-color)]/50 mt-16">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <WiqayaLogo className="w-8 h-8" />
            <div className="text-sm">
              <p className="text-white font-semibold">{t('nav.brand')}</p>
              <p className="text-xs text-gray-500">{t('landing.footer.tagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-gray-600">
            <ScanIcon className="w-3 h-3" />
            {t('landing.footer.powered')}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
