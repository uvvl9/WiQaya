import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from '../../lib/LocaleContext';
import { DashboardHookResult, RealtimeStatus } from '../../lib/useDashboardData';
import {
  ServerIcon,
  CheckCircleIcon,
  XCircleIcon,
  ActivityIcon,
  DatabaseIcon,
  RadioIcon,
  ScanIcon,
} from '../../constants';

interface Props {
  hookResult: DashboardHookResult;
}

interface LogEntry {
  id: number;
  time: string;
  message: string;
  type: 'info' | 'success' | 'warn' | 'detect';
}

let logIdCounter = 0;

function makeLog(message: string, type: LogEntry['type'] = 'info'): LogEntry {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return { id: logIdCounter++, time: `${hh}:${mm}:${ss}`, message, type };
}

const LOG_COLOR: Record<LogEntry['type'], string> = {
  info:    '#9CA3AF',
  success: '#00A99D',
  warn:    '#F59E0B',
  detect:  '#DC2626',
};

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      {ok
        ? <CheckCircleIcon className="w-4 h-4 text-[#00A99D]" />
        : <XCircleIcon className="w-4 h-4 text-[#F59E0B]" />
      }
      <span className="text-sm" style={{ color: ok ? '#00A99D' : '#F59E0B' }}>{label}</span>
    </div>
  );
}

const SystemStatusPage: React.FC<Props> = ({ hookResult }) => {
  const { data, status, pulse, refresh } = hookResult;
  const { t } = useLocale();

  const [logs, setLogs] = useState<LogEntry[]>(() => [
    makeLog('Monitoring system initialized', 'success'),
    makeLog('Database connection established', 'success'),
    makeLog('Realtime channel opening...', 'info'),
  ]);

  const logRef = useRef<HTMLDivElement>(null);
  const prevStatus = useRef<RealtimeStatus | null>(null);
  const prevPulse = useRef(pulse);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs((prev) => [...prev.slice(-49), makeLog(message, type)]);
  };

  useEffect(() => {
    if (prevStatus.current === null) {
      prevStatus.current = status;
      return;
    }
    if (status === prevStatus.current) return;
    prevStatus.current = status;

    if (status === 'live') {
      addLog('Realtime stream connected', 'success');
    } else if (status === 'polling') {
      addLog('Realtime unavailable — polling mode active', 'warn');
    } else if (status === 'error') {
      addLog('Realtime channel error detected', 'warn');
    } else if (status === 'connecting') {
      addLog('Attempting realtime connection...', 'info');
    }
  }, [status]);

  useEffect(() => {
    if (pulse === prevPulse.current) return;
    const diff = pulse - prevPulse.current;
    prevPulse.current = pulse;
    if (diff > 0 && data) {
      addLog('Dashboard data refreshed', 'info');
    }
  }, [pulse, data]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  const isLive = status === 'live';
  const isConnected = status === 'live' || status === 'polling';
  const lastSyncStr = data
    ? data.lastUpdated.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : t('systemStatus.never');

  const statusCards = [
    {
      icon: <RadioIcon className="w-5 h-5" />,
      label: t('systemStatus.supabaseRealtime'),
      ok: isLive,
      value: isLive ? t('systemStatus.connected') : status === 'connecting' ? t('systemStatus.connecting') : t('systemStatus.polling'),
    },
    {
      icon: <DatabaseIcon className="w-5 h-5" />,
      label: t('systemStatus.dbConnection'),
      ok: isConnected,
      value: isConnected ? t('systemStatus.connected') : t('systemStatus.disconnected'),
    },
    {
      icon: <ActivityIcon className="w-5 h-5" />,
      label: t('systemStatus.monitoringStream'),
      ok: !!data,
      value: data ? t('systemStatus.streamActive') : t('systemStatus.streamInactive'),
    },
    {
      icon: <ScanIcon className="w-5 h-5" />,
      label: t('systemStatus.lastSync'),
      ok: !!data,
      value: lastSyncStr,
    },
    {
      icon: <ServerIcon className="w-5 h-5" />,
      label: t('systemStatus.pollingInterval'),
      ok: true,
      value: t('systemStatus.pollingValue'),
    },
  ];

  return (
    <div className="px-6 py-10 flex flex-col gap-6 min-h-[calc(100vh-72px)]">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <ServerIcon className="w-4 h-4 text-[color:var(--color-brand-secondary)]" />
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-[color:var(--color-brand-secondary)]">
            {t('systemStatus.title')}
          </span>
        </div>
        <h1 className="text-3xl font-bold text-white">{t('systemStatus.title')}</h1>
        <p className="text-sm text-gray-400 mt-1">{t('systemStatus.subtitle')}</p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statusCards.map((card) => (
          <div key={card.label} className="glass-card rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <span style={{ color: card.ok ? '#00A99D' : '#F59E0B' }}>{card.icon}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 truncate">{card.label}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{
                  background: card.ok ? '#00A99D' : '#F59E0B',
                  boxShadow: `0 0 6px ${card.ok ? '#00A99D' : '#F59E0B'}66`,
                }}
              />
              <span className="text-sm font-semibold" style={{ color: card.ok ? '#00A99D' : '#F59E0B' }}>
                {card.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* System Health */}
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-gray-200 mb-5">{t('systemStatus.health')}</h3>
          <div className="flex flex-col gap-4">
            {[
              {
                label: t('systemStatus.realtimeConn'),
                ok: isLive,
                value: isLive ? t('systemStatus.connected') : status === 'connecting' ? t('systemStatus.connecting') : t('systemStatus.polling'),
              },
              {
                label: t('systemStatus.lastDbUpdate'),
                ok: !!data,
                value: lastSyncStr,
              },
              {
                label: t('systemStatus.monitoringStream'),
                ok: !!data,
                value: data ? t('systemStatus.streamActive') : t('systemStatus.streamInactive'),
              },
              {
                label: t('systemStatus.syncStatus'),
                ok: isConnected,
                value: isConnected ? t('systemStatus.synced') : t('systemStatus.outOfSync'),
              },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-4 py-2"
                style={{ borderBottom: '1px solid rgba(48,54,61,0.4)' }}>
                <span className="text-sm text-gray-400">{row.label}</span>
                <StatusBadge ok={row.ok} label={row.value} />
              </div>
            ))}
          </div>
        </div>

        {/* Monitoring Sources */}
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-gray-200 mb-5">{t('systemStatus.sources')}</h3>
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(0,169,157,0.12)', border: '1px solid rgba(0,169,157,0.25)' }}
              >
                <span className="text-sm font-bold text-[color:var(--color-brand-secondary)]">𝕏</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-200">{t('systemStatus.sources.x')}</p>
                <p className="text-xs text-gray-500 mt-0.5">Polling via n8n + twitterapi.io · Every 5 minutes</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A99D]" style={{ boxShadow: '0 0 4px #00A99D' }} />
                  <span className="text-xs text-[#00A99D]">{t('systemStatus.active')}</span>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(0,169,157,0.12)', border: '1px solid rgba(0,169,157,0.25)' }}
              >
                <DatabaseIcon className="w-5 h-5 text-[color:var(--color-brand-secondary)]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-200">{t('systemStatus.sources.supabase')}</p>
                <p className="text-xs text-gray-500 mt-0.5">postgres_changes · INSERT + UPDATE · post table</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: isLive ? '#00A99D' : '#F59E0B',
                      boxShadow: `0 0 4px ${isLive ? '#00A99D' : '#F59E0B'}`,
                    }}
                  />
                  <span className="text-xs" style={{ color: isLive ? '#00A99D' : '#F59E0B' }}>
                    {isLive ? t('systemStatus.connected') : t('systemStatus.polling')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Log */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div
          className="flex items-center justify-between px-5 py-3.5"
          style={{ borderBottom: '1px solid rgba(48,54,61,0.5)', background: 'rgba(0,0,0,0.2)' }}
        >
          <div className="flex items-center gap-2">
            <ActivityIcon className="w-4 h-4 text-[color:var(--color-brand-secondary)]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">{t('systemStatus.activityLog')}</h3>
          </div>
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#00A99D]" />
          </div>
        </div>
        <div
          ref={logRef}
          className="overflow-y-auto px-5 py-4 h-56"
          style={{ background: 'rgba(0,0,0,0.3)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
        >
          {logs.map((log) => (
            <div key={log.id} className="flex gap-3 text-[11px] leading-6 hover:bg-white/[0.02] px-1 rounded transition-colors">
              <span className="text-gray-600 flex-shrink-0">[{log.time}]</span>
              <span style={{ color: LOG_COLOR[log.type] }}>{log.message}</span>
            </div>
          ))}
        </div>
        <div
          className="px-5 py-2 flex items-center gap-2"
          style={{ borderTop: '1px solid rgba(48,54,61,0.4)', background: 'rgba(0,0,0,0.15)' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: isLive ? '#00A99D' : '#F59E0B' }}
          />
          <span className="text-[10px] text-gray-600 font-mono">
            {logs.length} events · {isLive ? 'realtime stream' : 'polling mode'}
          </span>
          <button
            onClick={() => { addLog('Manual refresh triggered', 'info'); refresh(); }}
            className="ms-auto text-[10px] text-gray-500 hover:text-gray-300 transition-colors font-mono"
          >
            {t('dashboard.refresh')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SystemStatusPage;
