import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { motion } from 'motion/react';
import { WeeklyIncident, TimeWindow } from '../../types';
import { useLocale } from '../../lib/LocaleContext';

interface Props {
  data: WeeklyIncident[];
  window?: TimeWindow;
}

const WeeklyLineChart: React.FC<Props> = ({ data, window = 'week' }) => {
  const { t } = useLocale();
  const total = data.reduce((s, d) => s + d.incidents, 0);
  const isMonth = window === 'month';
  const titleKey = isMonth ? 'chart.weekly.title.month' : 'chart.weekly.title';
  const subtitleKey = isMonth ? 'chart.weekly.subtitle.month' : 'chart.weekly.subtitle';
  // Thin out X-axis labels in 30-day mode so they don't overlap (every 5th tick)
  const xTickInterval = isMonth ? 4 : 0;

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[]; label?: string | number }) => {
    const { active, payload, label } = props;
    if (!active || !payload || !payload.length) return null;
    const first = payload[0] as { value: number };
    return (
      <div className="glass-card rounded-xl px-4 py-2 text-sm shadow-xl">
        <p className="font-semibold text-white">{label}</p>
        <p className="text-[color:var(--color-brand-secondary)] tabular-nums">
          {first.value} {t('chart.weekly.tooltip.incidents')}
        </p>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.1 }}
      className="glass-card rounded-2xl p-5 h-full flex flex-col"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-base font-semibold text-white">{t(titleKey)}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{t(subtitleKey)}</p>
        </div>
        <div className="text-end">
          <p className="text-2xl font-bold text-white tabular-nums">
            {total.toLocaleString()}
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500">
            {t('chart.weekly.total')}
          </p>
        </div>
      </div>

      <div className="flex-1 min-h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="weekly-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00A99D" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#00A99D" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#30363D" strokeDasharray="3 6" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              stroke="#6b7280"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              interval={xTickInterval}
              minTickGap={isMonth ? 8 : 0}
            />
            <YAxis
              stroke="#6b7280"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip content={tooltip} cursor={{ stroke: '#00A99D', strokeDasharray: 4 }} />
            <Area
              type="monotone"
              dataKey="incidents"
              stroke="#00A99D"
              strokeWidth={2.5}
              fill="url(#weekly-fill)"
              dot={isMonth ? false : { fill: '#00A99D', r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, stroke: '#0D1117', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

export default WeeklyLineChart;
