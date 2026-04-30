import React from 'react';
import { Page } from '../types';
import { WiqayaLogo, DashboardIcon, BookIcon } from '../constants';
import { useLocale } from '../lib/LocaleContext';

interface Props {
  current: Page;
  onNavigate: (page: Page) => void;
}

const TopNav: React.FC<Props> = ({ current, onNavigate }) => {
  const { t } = useLocale();

  const navButton = (page: Page, label: string, Icon: React.FC<{ className?: string }>) => {
    const active = current === page;
    return (
      <button
        onClick={() => onNavigate(page)}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
          active
            ? 'bg-[color:var(--color-brand-secondary)]/15 text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-brand-secondary)]/40'
            : 'text-gray-300 hover:text-white hover:bg-white/5'
        }`}
      >
        <Icon className="w-4 h-4" />
        {label}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-[color:var(--color-bg-dark)]/75 border-b border-[color:var(--color-border-color)]/70">
      <div className="max-w-7xl mx-auto ps-6 pe-32 py-4 flex items-center justify-between">
        <button
          onClick={() => onNavigate('Landing')}
          className="flex items-center gap-3 group"
        >
          <WiqayaLogo className="w-9 h-9 transition-transform group-hover:scale-110" />
          <div className="flex flex-col items-start leading-tight">
            <span className="text-lg font-bold tracking-tight text-white">
              {t('nav.brand')}
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-gray-400">
              {t('nav.tagline')}
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-2">
          {navButton('Dashboard', t('nav.dashboard'), DashboardIcon)}
          {navButton('Guideline', t('nav.guideline'), BookIcon)}
        </nav>
      </div>
    </header>
  );
};

export default TopNav;
