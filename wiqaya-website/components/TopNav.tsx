import React from 'react';
import { Page } from '../types';
import { DashboardIcon, BookIcon, BuildingIcon } from '../constants';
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
        key={page}
        onClick={() => onNavigate(page)}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
          active
            ? 'bg-[color:var(--color-brand-secondary)]/15 text-[color:var(--color-brand-secondary)] ring-1 ring-[color:var(--color-brand-secondary)]/40'
            : 'text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
        }`}
      >
        <Icon className="w-4 h-4" />
        {label}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-[color:var(--color-bg-dark)]/75 border-b border-[color:var(--color-border-color)]/70">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-center">
        <nav className="flex items-center gap-2">
          {navButton('Dashboard', t('nav.dashboard'), DashboardIcon)}
          {navButton('Guideline', t('nav.guideline'), BookIcon)}
          {navButton('About',     t('nav.about'),     BuildingIcon)}
        </nav>
      </div>
    </header>
  );
};

export default TopNav;
