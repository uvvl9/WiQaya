import React, { useState } from 'react';
import { useDashboardData } from '../lib/useDashboardData';
import { ContentType, DashboardSubPage, TimeWindow } from '../types';
import DashboardSidebar from './dashboard/DashboardSidebar';
import OverviewPage from './dashboard/OverviewPage';
import ThreatFeedPage from './dashboard/ThreatFeedPage';
import AnalyticsPage from './dashboard/AnalyticsPage';
import CategoriesPage from './dashboard/CategoriesPage';
import SystemStatusPage from './dashboard/SystemStatusPage';

const Dashboard: React.FC = () => {
  const [subPage, setSubPage] = useState<DashboardSubPage>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('week');
  const [selectedType, setSelectedType] = useState<ContentType | null>(null);

  const hookResult = useDashboardData(timeWindow, selectedType);

  return (
    <div className="flex" style={{ minHeight: 'calc(100vh - 72px)' }}>
      <DashboardSidebar
        active={subPage}
        onNavigate={setSubPage}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((c) => !c)}
        status={hookResult.status}
      />
      <div className="flex-1 min-w-0 overflow-x-hidden">
        {subPage === 'overview' && (
          <OverviewPage
            timeWindow={timeWindow}
            setTimeWindow={setTimeWindow}
            selectedType={selectedType}
            setSelectedType={setSelectedType}
            hookResult={hookResult}
          />
        )}
        {subPage === 'threat-feed' && <ThreatFeedPage hookResult={hookResult} />}
        {subPage === 'analytics' && (
          <AnalyticsPage
            hookResult={hookResult}
            timeWindow={timeWindow}
            setTimeWindow={setTimeWindow}
          />
        )}
        {subPage === 'categories' && <CategoriesPage hookResult={hookResult} />}
        {subPage === 'system-status' && <SystemStatusPage hookResult={hookResult} />}
      </div>
    </div>
  );
};

export default Dashboard;
