import React from 'react';
import { motion } from 'motion/react';
import { useTheme } from '../lib/ThemeContext';
import { useLocale } from '../lib/LocaleContext';
import { MoonIcon, SunIcon } from '../constants';

const SettingsToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale, t } = useLocale();

  const themeLabel = theme === 'dark' ? t('settings.theme.light') : t('settings.theme.dark');
  const languageLabel =
    locale === 'en' ? t('settings.language.ar') : t('settings.language.en');

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="fixed top-4 z-50 flex items-center gap-2 end-4"
      style={{ insetInlineEnd: '1rem' }}
    >
      <button
        onClick={toggleTheme}
        title={themeLabel}
        aria-label={themeLabel}
        className="w-10 h-10 flex items-center justify-center rounded-xl glass-card text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-border-color)]/60 hover:ring-[color:var(--color-brand-secondary)]/60 hover:-translate-y-0.5 transition-all"
      >
        {theme === 'dark' ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
      </button>
      <button
        onClick={toggleLocale}
        title={languageLabel}
        aria-label={languageLabel}
        className="h-10 px-3 min-w-[2.5rem] flex items-center justify-center rounded-xl glass-card text-sm font-bold text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-border-color)]/60 hover:ring-[color:var(--color-brand-secondary)]/60 hover:-translate-y-0.5 transition-all"
      >
        {locale === 'en' ? 'ع' : 'EN'}
      </button>
    </motion.div>
  );
};

export default SettingsToggle;
