import React, { useEffect, useMemo, useState } from 'react';
import { useLocale } from '../../lib/LocaleContext';
import { TranslationKey } from '../../lib/translations';
import { ContentType, CONTENT_TYPES, RiskLevel, ThreatFeedRow } from '../../types';
import { DashboardHookResult } from '../../lib/useDashboardData';
import { getThreatFeedRows } from '../../lib/queries';
import { RISK_COLORS, TYPE_COLORS, RadioIcon, FilterIcon, ChevronLeftIcon, ChevronRightIcon } from '../../constants';
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, Tooltip } from 'recharts';

interface Props {
  hookResult: DashboardHookResult;
}

const PAGE_SIZE = 20;
const SEVERITY_ORDER: RiskLevel[] = ['high', 'medium', 'low'];

function severityLabel(lvl: RiskLevel | null): string {
  if (!lvl || lvl === 'safe') return '—';
  return lvl.charAt(0).toUpperCase() + lvl.slice(1);
}

function riskColor(lvl: RiskLevel | null): string {
  if (lvl === 'high') return RISK_COLORS.High;
  if (lvl === 'medium') return RISK_COLORS.Medium;
  if (lvl === 'low') return RISK_COLORS.Low;
  return '#6B7280';
}

const ThreatFeedPage: React.FC<Props> = ({ hookResult }) => {
  const { raw, loading, status } = hookResult;
  const { t, locale } = useLocale();
  const localeCode = locale === 'ar' ? 'ar-EG' : undefined;

  const [catFilter, setCatFilter] = useState<ContentType | ''>('');
  const [sevFilter, setSevFilter] = useState<RiskLevel | ''>('');
  const [currentPage, setCurrentPage] = useState(1);

  const allThreats: ThreatFeedRow[] = useMemo(() => {
    if (!raw) return [];
    return getThreatFeedRows(raw.rows, 500);
  }, [raw]);

  const filtered = useMemo(() => {
    return allThreats.filter((row) => {
      if (catFilter && !row.categories.includes(catFilter as ContentType)) return false;
      if (sevFilter && row.risk_level !== sevFilter) return false;
      return true;
    });
  }, [allThreats, catFilter, sevFilter]);

  // Reset to first page whenever filters change
  useEffect(() => { setCurrentPage(1); }, [catFilter, sevFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageRows = filtered.slice((safeCurrentPage - 1) * PAGE_SIZE, safeCurrentPage * PAGE_SIZE);

  const severityDist = useMemo(() => {
    const counts = { high: 0, medium: 0, low: 0 };
    for (const r of allThreats) {
      if (r.risk_level === 'high') counts.high++;
      else if (r.risk_level === 'medium') counts.medium++;
      else if (r.risk_level === 'low') counts.low++;
    }
    return [
      { name: 'High', value: counts.high, color: RISK_COLORS.High },
      { name: 'Medium', value: counts.medium, color: RISK_COLORS.Medium },
      { name: 'Low', value: counts.low, color: RISK_COLORS.Low },
    ];
  }, [allThreats]);

  const isLive = status === 'live';

  return (
    <div className="px-6 py-10 flex flex-col min-h-[calc(100vh-72px)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <RadioIcon className="w-4 h-4 text-[color:var(--color-brand-secondary)]" />
            <span
              className="text-xs uppercase tracking-[0.2em] font-semibold"
              style={{ color: isLive ? '#00A99D' : '#F59E0B' }}
            >
              {isLive ? t('dashboard.status.live') : t('dashboard.status.polling')}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white">{t('threatFeed.title')}</h1>
          <p className="text-sm text-gray-400 mt-1">{t('threatFeed.subtitle')}</p>
        </div>
        <div className="text-xs text-gray-500 tabular-nums">
          {loading
            ? t('threatFeed.loading')
            : `${filtered.length} ${t('threatFeed.filter.all').toLowerCase()} · ${t('threatFeed.col.time')} ${safeCurrentPage}/${totalPages}`}
        </div>
      </div>

      <div className="flex gap-5 flex-col xl:flex-row">
        {/* Main table */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap">
            <FilterIcon className="w-4 h-4 text-gray-500" />
            <label className="flex items-center gap-2 text-xs font-medium text-gray-400">
              {t('threatFeed.filter.category')}
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as ContentType | '')}
                className="bg-[color:var(--color-bg-light)] text-white text-xs rounded-lg px-2 py-1.5 border border-white/10 focus:outline-none focus:ring-1 focus:ring-[color:var(--color-brand-secondary)]"
              >
                <option value="">{t('threatFeed.filter.all')}</option>
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>{t(`type.${ct}` as TranslationKey)}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-400">
              {t('threatFeed.filter.severity')}
              <select
                value={sevFilter}
                onChange={(e) => setSevFilter(e.target.value as RiskLevel | '')}
                className="bg-[color:var(--color-bg-light)] text-white text-xs rounded-lg px-2 py-1.5 border border-white/10 focus:outline-none focus:ring-1 focus:ring-[color:var(--color-brand-secondary)]"
              >
                <option value="">{t('threatFeed.filter.all')}</option>
                {SEVERITY_ORDER.map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </label>
            {(catFilter || sevFilter) && (
              <button
                onClick={() => { setCatFilter(''); setSevFilter(''); }}
                className="text-xs text-gray-500 hover:text-gray-300 underline underline-offset-2 transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          {/* Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(48,54,61,0.8)' }}>
                    {[
                      t('threatFeed.col.time'),
                      t('threatFeed.col.category'),
                      t('threatFeed.col.severity'),
                      t('threatFeed.col.externalPostId'),
                    ].map((label) => (
                      <th
                        key={label}
                        className="text-left px-5 py-4 text-[11px] font-semibold uppercase tracking-widest text-gray-500"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-16 text-center text-sm text-gray-500">
                        {allThreats.length === 0 ? t('threatFeed.noData') : t('threatFeed.empty')}
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row, idx) => {
                      const ts = new Date(
                        row.analyzed_at.endsWith('Z') ? row.analyzed_at : row.analyzed_at + 'Z'
                      );
                      const timeStr = ts.toLocaleString(localeCode, {
                        month: 'short', day: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      });
                      const rc = riskColor(row.risk_level);
                      const isLast = idx === pageRows.length - 1;
                      return (
                        <tr
                          key={row.post_id}
                          className="hover:bg-white/[0.03] transition-colors group"
                          style={{ borderBottom: isLast ? undefined : '1px solid rgba(48,54,61,0.4)' }}
                        >
                          {/* Time */}
                          <td className="px-5 py-5">
                            <span className="font-mono text-sm text-gray-400 whitespace-nowrap">
                              {timeStr}
                            </span>
                          </td>

                          {/* Category */}
                          <td className="px-5 py-5">
                            <div className="flex flex-wrap gap-1.5">
                              {row.categories.length === 0 ? (
                                <span className="text-gray-600 text-sm">—</span>
                              ) : (
                                row.categories.map((cat) => (
                                  <span
                                    key={cat}
                                    className="text-xs font-semibold px-2.5 py-1 rounded-full"
                                    style={{
                                      background: `${TYPE_COLORS[cat]}20`,
                                      color: TYPE_COLORS[cat],
                                      border: `1px solid ${TYPE_COLORS[cat]}40`,
                                    }}
                                  >
                                    {t(`type.${cat}` as TranslationKey)}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>

                          {/* Severity */}
                          <td className="px-5 py-5">
                            <span
                              className="text-xs font-bold uppercase px-3 py-1.5 rounded-full"
                              style={{
                                background: `${rc}18`,
                                color: rc,
                                border: `1px solid ${rc}50`,
                                boxShadow: `0 0 8px ${rc}20`,
                              }}
                            >
                              {severityLabel(row.risk_level)}
                            </span>
                          </td>

                          {/* External Post ID */}
                          <td className="px-5 py-5">
                            {row.external_post_id ? (
                              <a
                                href={`https://x.com/i/web/status/${row.external_post_id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-sm text-gray-400 group-hover:text-[color:var(--color-brand-secondary)] transition-colors hover:underline underline-offset-2"
                              >
                                {row.external_post_id}
                              </a>
                            ) : (
                              <span className="font-mono text-sm text-gray-600">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">
                {(safeCurrentPage - 1) * PAGE_SIZE + 1}–{Math.min(safeCurrentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safeCurrentPage === 1}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeftIcon className="w-3.5 h-3.5" />
                  Prev
                </button>

                {/* Page number pills */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - safeCurrentPage) <= 1)
                    .reduce<(number | '…')[]>((acc, p, i, arr) => {
                      if (i > 0 && (p as number) - (arr[i - 1] as number) > 1) acc.push('…');
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, i) =>
                      p === '…' ? (
                        <span key={`ellipsis-${i}`} className="px-1 text-xs text-gray-600">…</span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => setCurrentPage(p as number)}
                          className="w-8 h-8 rounded-lg text-xs font-semibold transition-all"
                          style={
                            safeCurrentPage === p
                              ? {
                                  background: 'rgba(0,169,157,0.15)',
                                  color: '#00A99D',
                                  border: '1px solid rgba(0,169,157,0.4)',
                                }
                              : { color: '#6B7280' }
                          }
                        >
                          {p}
                        </button>
                      )
                    )}
                </div>

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safeCurrentPage === totalPages}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  Next
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Severity Distribution Side Card */}
        <div className="xl:w-56 flex-shrink-0">
          <div className="glass-card rounded-2xl p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-4">
              {t('threatFeed.severityDist')}
            </h3>
            <div className="h-36 mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityDist} barSize={28}>
                  <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ background: '#161B22', border: '1px solid #30363D', borderRadius: 10, fontSize: 11 }}
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {severityDist.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} fillOpacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col gap-3">
              {severityDist.map((s) => (
                <div key={s.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                    <span className="text-xs text-gray-400">{s.name}</span>
                  </div>
                  <span className="text-sm font-semibold tabular-nums" style={{ color: s.color }}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ThreatFeedPage;
