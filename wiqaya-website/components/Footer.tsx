import React from 'react';
import { motion } from 'motion/react';
import { Page } from '../types';
import { ScanIcon, GithubIcon } from '../constants';
import { useLocale } from '../lib/LocaleContext';
import { useTheme } from '../lib/ThemeContext';
import { TranslationKey } from '../lib/translations';

interface Props {
  onNavigate: (page: Page) => void;
}

const Footer: React.FC<Props> = ({ onNavigate }) => {
  const { t } = useLocale();
  const { theme } = useTheme();
  const brandBaseColor = theme === 'dark' ? '#ffffff' : '#111827';

  return (
    <footer className="relative border-t border-[color:var(--color-border-color)]/50 mt-4">
      <div className="max-w-6xl mx-auto px-6 pt-12 pb-6">
        <div className="grid sm:grid-cols-3 gap-10 pb-10 border-b border-white/5">
          {/* Brand */}
          <div>
            <motion.button
              onClick={() => onNavigate('Landing')}
              className="text-xl font-black mb-1 block text-start"
              style={{ color: brandBaseColor }}
              whileHover={{ color: '#00A99D', x: 8 }}
              transition={{ type: 'spring', stiffness: 350, damping: 22 }}
            >
              {t('nav.brand')}
            </motion.button>
            <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mb-4">{t('nav.tagline')}</p>
            <p className="text-xs text-gray-500 leading-relaxed">{t('footer.desc')}</p>
          </div>

          {/* Nav links */}
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 font-semibold mb-4">{t('footer.nav.title')}</p>
            <div className="space-y-2">
              {(
                [
                  ['Dashboard', 'nav.dashboard'],
                  ['Guideline', 'nav.guideline'],
                  ['About',     'nav.about'],
                ] as [Page, TranslationKey][]
              ).map(([page, labelKey]) => (
                <button
                  key={page}
                  onClick={() => onNavigate(page)}
                  className="block text-sm text-gray-400 hover:text-white transition-colors"
                >
                  {t(labelKey)}
                </button>
              ))}
            </div>
          </div>

          {/* Project info */}
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 font-semibold mb-4">{t('footer.project.title')}</p>
            <div className="space-y-2 text-sm text-gray-400">
              <p>{t('footer.university')}</p>
              <p>{t('footer.graduation')}</p>
              <p className="text-xs text-gray-600 mt-3">{t('landing.footer.powered')}</p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-gray-600">
          <div className="flex items-center gap-2">
            <ScanIcon className="w-3 h-3" />
            <span>WiQaya · {t('footer.rights')}</span>
          </div>
          <div className="flex items-center gap-4">
            <span>{t('footer.graduation')}</span>
            <a
              href="https://github.com/uvvl9/WiQaya"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-gray-500 hover:text-white transition-colors"
            >
              <GithubIcon className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
