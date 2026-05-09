import { DashboardData, TimeWindow } from '../types';
import { Locale, TranslationKey } from './translations';

interface GenerateReportArgs {
  data: DashboardData;
  locale: Locale;
  t: (key: TranslationKey) => string;
  window?: TimeWindow;
}

const RISK_COLORS = ['#F59E0B', '#FB923C', '#DC2626'] as const;

// Opens a print-ready HTML report in a new browser window.
// Supports RTL layout for Arabic locale; user clicks the in-page Print button to save as PDF.
export function generateReport({ data, locale, t, window: timeWindow = 'week' }: GenerateReportArgs): void {
  const win = window.open('about:blank', '_blank', 'width=960,height=1200');
  if (!win) {
    alert(t('report.popup.blocked'));
    return;
  }

  const isRtl = locale === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';
  const lang = isRtl ? 'ar' : 'en';
  const intlLocale = isRtl ? 'ar-EG' : 'en-US';
  const isMonth = timeWindow === 'month';
  const periodDays = isMonth ? 30 : 7;

  const now = new Date();
  const startPeriod = new Date(now);
  startPeriod.setDate(now.getDate() - (periodDays - 1));

  const generatedLabel = now.toLocaleString(intlLocale, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const fmtDate = (d: Date) =>
    d.toLocaleDateString(intlLocale, { year: 'numeric', month: 'short', day: '2-digit' });
  const periodLabel = `${fmtDate(startPeriod)} — ${fmtDate(now)}`;

  const subtitleKey: TranslationKey = isMonth ? 'report.subtitle.month' : 'report.subtitle.week';
  const riskHeadingKey: TranslationKey = isMonth ? 'report.risk.heading.month' : 'report.risk.heading.week';
  const dailyHeadingKey: TranslationKey = isMonth ? 'report.weekly.heading.month' : 'report.weekly.heading.week';
  const typesHeadingKey: TranslationKey = isMonth ? 'report.types.heading.month' : 'report.types.heading.week';
  const compareHeadingKey: TranslationKey = isMonth ? 'report.compare.heading.month' : 'report.compare.heading.week';
  const thisColKey: TranslationKey = isMonth ? 'report.col.thisMonth' : 'report.col.thisWeek';
  const harmfulKpiKey: TranslationKey = isMonth ? 'kpi.harmfulMonth' : 'kpi.harmfulWeek';
  const harmfulKpiSubKey: TranslationKey = isMonth ? 'kpi.harmfulMonth.sub' : 'kpi.harmfulWeek.sub';
  const trendingSubKey: TranslationKey = isMonth ? 'kpi.trendingType.sub.month' : 'kpi.trendingType.sub';

  const totalHarmful = data.riskDistribution.reduce((s, r) => s + r.value, 0);
  const totalIncidents = data.weeklyIncidents.reduce((s, w) => s + w.incidents, 0);

  const riskRows = [
    { name: t('chart.risk.legend.low'), value: data.riskDistribution[0].value, color: RISK_COLORS[0] },
    { name: t('chart.risk.legend.medium'), value: data.riskDistribution[1].value, color: RISK_COLORS[1] },
    { name: t('chart.risk.legend.high'), value: data.riskDistribution[2].value, color: RISK_COLORS[2] },
  ];

  const typeRows = data.typeBreakdown.map((b) => ({
    name: t(`type.${b.name}` as TranslationKey),
    count: b.count,
  }));
  const totalTypes = typeRows.reduce((s, x) => s + x.count, 0);

  const compareRows = data.riskRadar.map((r) => ({
    name: t(`type.${r.type}` as TranslationKey),
    current: r.current,
    previous: r.previous,
    delta: r.current - r.previous,
  }));

  const trendingLabel = data.kpis.trendingType
    ? t(`type.${data.kpis.trendingType}` as TranslationKey)
    : '—';

  const html = `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<title>${esc(t('report.title'))}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body {
    font-family: ${isRtl ? "'Segoe UI', 'Tahoma', sans-serif" : "-apple-system, 'Segoe UI', system-ui, sans-serif"};
    color: #111;
    margin: 0;
    padding: 32px;
    background: #fafafa;
  }
  .doc { max-width: 880px; margin: 0 auto; background: #fff; padding: 36px; box-shadow: 0 1px 4px rgba(0,0,0,0.05); }
  .header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; border-bottom: 3px solid #00A99D; padding-bottom: 14px; margin-bottom: 22px; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand .logo { width: 44px; height: 44px; flex-shrink: 0; }
  .brand h1 { margin: 0; font-size: 22px; color: #111; }
  .brand p { margin: 2px 0 0; font-size: 12px; color: #555; }
  .meta { font-size: 11px; color: #555; text-align: ${isRtl ? 'left' : 'right'}; line-height: 1.6; }
  .meta strong { color: #111; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 1.2px; color: #00A99D; border-bottom: 1px solid #e5e5e5; padding-bottom: 6px; margin: 26px 0 12px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .kpi { border: 1px solid #e5e5e5; border-radius: 8px; padding: 12px 14px; }
  .kpi .label { font-size: 9.5px; text-transform: uppercase; letter-spacing: 1px; color: #777; }
  .kpi .value { font-size: 22px; font-weight: 700; margin-top: 4px; color: #111; }
  .kpi .sub { font-size: 10px; color: #888; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: ${isRtl ? 'right' : 'left'}; padding: 8px 10px; border-bottom: 1px solid #eee; vertical-align: middle; }
  th { background: #f7f7f7; text-transform: uppercase; font-size: 10px; letter-spacing: 1px; color: #555; font-weight: 700; }
  tfoot td { font-weight: 700; background: #fafafa; }
  .pill { display: inline-block; padding: 3px 10px; border-radius: 999px; color: #fff; font-size: 10px; font-weight: 700; }
  .delta-up { color: #DC2626; font-weight: 700; }
  .delta-down { color: #16a34a; font-weight: 700; }
  .delta-eq { color: #888; }
  .footer { margin-top: 30px; padding-top: 12px; border-top: 1px solid #e5e5e5; font-size: 10px; color: #888; text-align: center; }
  .actions { position: fixed; top: 16px; ${isRtl ? 'left' : 'right'}: 16px; display: flex; gap: 8px; z-index: 10; }
  .actions button { font: inherit; padding: 9px 16px; border-radius: 8px; background: #00A99D; color: #fff; border: 0; cursor: pointer; font-weight: 600; box-shadow: 0 2px 6px rgba(0,169,157,0.3); }
  .actions button.ghost { background: #fff; color: #555; border: 1px solid #ddd; box-shadow: none; }
  .actions button:hover { filter: brightness(1.05); }
  @media print {
    body { background: #fff; padding: 0; }
    .doc { box-shadow: none; padding: 14mm; max-width: none; }
    .actions { display: none; }
  }
</style>
</head>
<body>
  <div class="actions">
    <button onclick="window.print()">${esc(t('report.print'))}</button>
    <button class="ghost" onclick="window.close()">${esc(t('report.close'))}</button>
  </div>
  <div class="doc">
    <div class="header">
      <div class="brand">
        <svg class="logo" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="wiqaya-shield" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#00A99D" />
              <stop offset="100%" stop-color="#003366" />
            </linearGradient>
          </defs>
          <path d="M24 3 L42 10 V24 C42 34 34 42 24 45 C14 42 6 34 6 24 V10 Z" fill="url(#wiqaya-shield)" stroke="#FFC72C" stroke-width="1.5" />
          <path d="M16 24 L22 30 L33 18" stroke="#FFC72C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        </svg>
        <div>
          <h1>${esc(t('report.title'))}</h1>
          <p>${esc(t(subtitleKey))}</p>
        </div>
      </div>
      <div class="meta">
        <div><strong>${esc(t('report.generated'))}:</strong> ${esc(generatedLabel)}</div>
        <div><strong>${esc(t('report.period'))}:</strong> ${esc(periodLabel)}</div>
      </div>
    </div>

    <h2>${esc(t('report.kpis.heading'))}</h2>
    <div class="kpis">
      <div class="kpi">
        <div class="label">${esc(t('kpi.detectedToday'))}</div>
        <div class="value">${data.kpis.tweetsDetectedToday.toLocaleString(intlLocale)}</div>
        <div class="sub">${esc(t('kpi.detectedToday.sub'))}</div>
      </div>
      <div class="kpi">
        <div class="label">${esc(t('kpi.totalScanned'))}</div>
        <div class="value">${data.kpis.totalScanned.toLocaleString(intlLocale)}</div>
        <div class="sub">${esc(t('kpi.totalScanned.sub'))}</div>
      </div>
      <div class="kpi">
        <div class="label">${esc(t(harmfulKpiKey))}</div>
        <div class="value">${data.kpis.harmfulPercentWeek}%</div>
        <div class="sub">${esc(t(harmfulKpiSubKey))}</div>
      </div>
      <div class="kpi">
        <div class="label">${esc(t('kpi.trendingType'))}</div>
        <div class="value" style="font-size:16px;">${esc(trendingLabel)}</div>
        <div class="sub">${esc(t(trendingSubKey))}</div>
      </div>
    </div>

    <h2>${esc(t(riskHeadingKey))}</h2>
    <table>
      <thead><tr>
        <th>${esc(t('report.col.level'))}</th>
        <th>${esc(t('report.col.count'))}</th>
        <th>${esc(t('report.col.share'))}</th>
      </tr></thead>
      <tbody>
        ${riskRows
          .map(
            (r) => `<tr>
            <td><span class="pill" style="background:${r.color}">${esc(r.name)}</span></td>
            <td>${r.value}</td>
            <td>${totalHarmful ? Math.round((r.value / totalHarmful) * 100) : 0}%</td>
          </tr>`
          )
          .join('')}
      </tbody>
      <tfoot><tr>
        <td>${esc(t('report.totals'))}</td>
        <td>${totalHarmful}</td>
        <td>100%</td>
      </tr></tfoot>
    </table>

    <h2>${esc(t(dailyHeadingKey))}</h2>
    <table>
      <thead><tr>
        <th>${esc(t('report.col.day'))}</th>
        <th>${esc(t('report.col.incidents'))}</th>
      </tr></thead>
      <tbody>
        ${data.weeklyIncidents
          .map((w) => `<tr><td>${esc(w.dateLabel)}</td><td>${w.incidents}</td></tr>`)
          .join('')}
      </tbody>
      <tfoot><tr>
        <td>${esc(t('report.totals'))}</td>
        <td>${totalIncidents}</td>
      </tr></tfoot>
    </table>

    <h2>${esc(t(typesHeadingKey))}</h2>
    <table>
      <thead><tr>
        <th>${esc(t('report.col.category'))}</th>
        <th>${esc(t('report.col.count'))}</th>
        <th>${esc(t('report.col.share'))}</th>
      </tr></thead>
      <tbody>
        ${typeRows
          .map(
            (x) => `<tr>
            <td>${esc(x.name)}</td>
            <td>${x.count}</td>
            <td>${totalTypes ? Math.round((x.count / totalTypes) * 100) : 0}%</td>
          </tr>`
          )
          .join('')}
      </tbody>
      <tfoot><tr>
        <td>${esc(t('report.totals'))}</td>
        <td>${totalTypes}</td>
        <td>100%</td>
      </tr></tfoot>
    </table>

    <h2>${esc(t(compareHeadingKey))}</h2>
    <table>
      <thead><tr>
        <th>${esc(t('report.col.category'))}</th>
        <th>${esc(t(thisColKey))}</th>
        <th>${esc(t('report.col.previous'))}</th>
        <th>${esc(t('report.col.change'))}</th>
      </tr></thead>
      <tbody>
        ${compareRows
          .map((r) => {
            const cls = r.delta > 0 ? 'delta-up' : r.delta < 0 ? 'delta-down' : 'delta-eq';
            const sign = r.delta > 0 ? '+' : '';
            return `<tr>
              <td>${esc(r.name)}</td>
              <td>${r.current}</td>
              <td>${r.previous}</td>
              <td class="${cls}">${sign}${r.delta}</td>
            </tr>`;
          })
          .join('')}
      </tbody>
    </table>

    <div class="footer">${esc(t('report.footer'))}</div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

// Escapes HTML special characters to prevent XSS in the report template string
function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}
