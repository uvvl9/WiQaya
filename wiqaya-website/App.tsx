import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Page } from './types';
import TopNav from './components/TopNav';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import Guideline from './components/Guideline';
import About from './components/About';
import Footer from './components/Footer';
import SettingsToggle from './components/SettingsToggle';
import BrandButton from './components/BrandButton';
import { ThemeProvider } from './lib/ThemeContext';
import { LocaleProvider } from './lib/LocaleContext';

const HASH_TO_PAGE: Record<string, Page> = {
  '': 'Landing',
  '#/': 'Landing',
  '#/landing': 'Landing',
  '#/dashboard': 'Dashboard',
  '#/guideline': 'Guideline',
  '#/about': 'About',
};
const PAGE_TO_HASH: Record<Page, string> = {
  Landing: '#/',
  Dashboard: '#/dashboard',
  Guideline: '#/guideline',
  About: '#/about',
};

function pageFromHash(hash: string): Page {
  return HASH_TO_PAGE[hash.toLowerCase()] ?? 'Landing';
}

const AppShell: React.FC = () => {
  const [page, setPage] = useState<Page>(() =>
    typeof window === 'undefined' ? 'Landing' : pageFromHash(window.location.hash)
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  useEffect(() => {
    const target = PAGE_TO_HASH[page];
    if (window.location.hash !== target) {
      window.history.replaceState(null, '', target);
    }
  }, [page]);

  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (p: Page) => setPage(p);

  return (
    <div className="min-h-screen bg-[color:var(--color-bg-dark)] text-gray-200">
      <SettingsToggle />
      <BrandButton onNavigate={navigate} />
      <TopNav current={page} onNavigate={navigate} />

      <AnimatePresence mode="wait">
        <motion.main
          key={page}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
        >
          {page === 'Landing'   && <LandingPage onNavigate={navigate} />}
          {page === 'Dashboard' && <Dashboard />}
          {page === 'Guideline' && <Guideline />}
          {page === 'About'     && <About onNavigate={navigate} />}
        </motion.main>
      </AnimatePresence>
      <Footer onNavigate={navigate} />
    </div>
  );
};

const App: React.FC = () => (
  <ThemeProvider>
    <LocaleProvider>
      <AppShell />
    </LocaleProvider>
  </ThemeProvider>
);

export default App;
