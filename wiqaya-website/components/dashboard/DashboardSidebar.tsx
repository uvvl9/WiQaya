import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocale } from '../../lib/LocaleContext';
import { useTheme } from '../../lib/ThemeContext';
import { DashboardSubPage } from '../../types';
import { TranslationKey } from '../../lib/translations';
import { RealtimeStatus } from '../../lib/useDashboardData';
import {
  LayoutGridIcon,
  RadioIcon,
  BarChart2Icon,
  TagIcon,
  ServerIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '../../constants';

interface SidebarItem {
  id: DashboardSubPage;
  icon: React.ReactNode;
  labelKey: TranslationKey;
}

const ITEMS: SidebarItem[] = [
  { id: 'overview',       icon: <LayoutGridIcon className="w-[18px] h-[18px]" />, labelKey: 'sidebar.overview' },
  { id: 'threat-feed',   icon: <RadioIcon className="w-[18px] h-[18px]" />,      labelKey: 'sidebar.threatFeed' },
  { id: 'analytics',     icon: <BarChart2Icon className="w-[18px] h-[18px]" />,  labelKey: 'sidebar.analytics' },
  { id: 'categories',    icon: <TagIcon className="w-[18px] h-[18px]" />,         labelKey: 'sidebar.categories' },
  { id: 'system-status', icon: <ServerIcon className="w-[18px] h-[18px]" />,     labelKey: 'sidebar.systemStatus' },
];

const STATUS_COLOR: Record<RealtimeStatus, string> = {
  live:       '#00A99D',
  connecting: '#F59E0B',
  polling:    '#F59E0B',
  error:      '#DC2626',
};

interface Props {
  active: DashboardSubPage;
  onNavigate: (page: DashboardSubPage) => void;
  collapsed: boolean;
  onToggle: () => void;
  status: RealtimeStatus;
}

const DashboardSidebar: React.FC<Props> = ({ active, onNavigate, collapsed, onToggle, status }) => {
  const { t, dir } = useLocale();
  const { theme } = useTheme();
  const isRtl = dir === 'rtl';
  const isLight = theme === 'light';

  return (
    <motion.aside
      animate={{ width: collapsed ? 56 : 220 }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className="relative flex-shrink-0 flex flex-col overflow-hidden z-10"
      style={{
        minHeight: 'calc(100vh - 72px)',
        background: 'var(--color-bg-light)',
        borderInlineEnd: '1px solid var(--color-border-color)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-3"
        style={{ borderBottom: '1px solid var(--color-border-color)' }}
      >
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: isRtl ? 6 : -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isRtl ? 6 : -6 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-2 min-w-0"
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{
                  background: STATUS_COLOR[status],
                  boxShadow: `0 0 6px ${STATUS_COLOR[status]}88`,
                  animation: 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
                }}
              />
              <span className={`text-[10px] font-semibold uppercase tracking-widest truncate ${isLight ? 'text-gray-500' : 'text-gray-500'}`}>
                WiQaya
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={onToggle}
          className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ms-auto ${isLight ? 'text-gray-500 hover:text-gray-800 hover:bg-black/5' : 'text-gray-600 hover:text-gray-300 hover:bg-white/5'}`}
          title={t(collapsed ? 'sidebar.expand' : 'sidebar.collapse')}
        >
          {isRtl
            ? (collapsed ? <ChevronLeftIcon className="w-4 h-4" /> : <ChevronRightIcon className="w-4 h-4" />)
            : (collapsed ? <ChevronRightIcon className="w-4 h-4" /> : <ChevronLeftIcon className="w-4 h-4" />)
          }
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex flex-col gap-0.5 p-2 flex-1 pt-3">
        {ITEMS.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? t(item.labelKey) : undefined}
              className={[
                'relative flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-medium',
                'transition-all duration-150 overflow-hidden text-start w-full',
                isActive
                  ? 'text-[color:var(--color-brand-secondary)]'
                  : isLight
                    ? 'text-gray-600 hover:text-gray-900 hover:bg-black/[0.05]'
                    : 'text-gray-500 hover:text-gray-200 hover:bg-white/[0.04]',
              ].join(' ')}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: 'rgba(0,169,157,0.08)',
                    boxShadow: isRtl
                      ? 'inset -2px 0 0 #00A99D'
                      : 'inset 2px 0 0 #00A99D',
                  }}
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative flex-shrink-0 flex items-center justify-center w-5">
                {item.icon}
              </span>
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.12 }}
                    className="relative whitespace-nowrap overflow-hidden"
                  >
                    {t(item.labelKey)}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </nav>

      {/* Footer dot */}
      {collapsed && (
        <div className="p-3 flex justify-center">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: STATUS_COLOR[status], opacity: 0.6 }}
          />
        </div>
      )}
    </motion.aside>
  );
};

export default DashboardSidebar;
