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
const AppShell: React.FC = () => {
  const [page, setPage] = useState<Page>('Landing');

  // Scroll to top on every page transition
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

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
