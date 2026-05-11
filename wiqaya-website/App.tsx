import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Page } from './types';
import TopNav from './components/TopNav';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import Guideline from './components/Guideline';
import SettingsToggle from './components/SettingsToggle';
import { ThemeProvider } from './lib/ThemeContext';
import { LocaleProvider } from './lib/LocaleContext';

// ── AppShell ──────────────────────────────────────────────────────────────────
// Handles client-side routing between Landing, Dashboard, and Guideline pages.
// Uses the URL hash so a browser refresh keeps the user on the same page and
// the browser back/forward buttons behave naturally.
const HASH_TO_PAGE: Record<string, Page> = {
  '': 'Landing',
  '#/': 'Landing',
  '#/landing': 'Landing',
  '#/dashboard': 'Dashboard',
  '#/guideline': 'Guideline',
};
const PAGE_TO_HASH: Record<Page, string> = {
  Landing: '#/',
  Dashboard: '#/dashboard',
  Guideline: '#/guideline',
};

function pageFromHash(hash: string): Page {
  return HASH_TO_PAGE[hash.toLowerCase()] ?? 'Landing';
}

const AppShell: React.FC = () => {
  const [page, setPage] = useState<Page>(() =>
    typeof window === 'undefined' ? 'Landing' : pageFromHash(window.location.hash)
  );

  // Scroll to top on every page transition
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  // Keep the URL hash in sync with the current page so refresh preserves it
  useEffect(() => {
    const target = PAGE_TO_HASH[page];
    if (window.location.hash !== target) {
      window.history.replaceState(null, '', target);
    }
  }, [page]);

  // React to browser back/forward (or manual hash edits)
  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (p: Page) => setPage(p);

  return (
    <div className="min-h-screen bg-[color:var(--color-bg-dark)] text-gray-200">
      <SettingsToggle />
      {/* TopNav is hidden on the landing page */}
      {page !== 'Landing' && <TopNav current={page} onNavigate={navigate} />}

      {/* Animate page transitions with Framer Motion */}
      <AnimatePresence mode="wait">
        <motion.main
          key={page}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
        >
          {page === 'Landing' && <LandingPage onNavigate={navigate} />}
          {page === 'Dashboard' && <Dashboard />}
          {page === 'Guideline' && <Guideline />}
        </motion.main>
      </AnimatePresence>
    </div>
  );
};

// ThemeProvider and LocaleProvider wrap the entire app for global state access
const App: React.FC = () => (
  <ThemeProvider>
    <LocaleProvider>
      <AppShell />
    </LocaleProvider>
  </ThemeProvider>
);

export default App;
