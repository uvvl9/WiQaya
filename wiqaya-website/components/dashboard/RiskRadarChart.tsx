import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { motion } from 'motion/react';
import { RadarPoint, TimeWindow } from '../../types';
import { useLocale } from '../../lib/LocaleContext';
import { TranslationKey } from '../../lib/translations';

interface Props {
  data: RadarPoint[];
  window?: TimeWindow;
}

const RiskRadarChart: React.FC<Props> = ({ data, window = 'week' }) => {
  const { t } = useLocale();
  const isMonth = window === 'month';
  const subtitleKey = isMonth ? 'chart.radar.subtitle.month' : 'chart.radar.subtitle';
  const currentLabel = t(isMonth ? 'chart.radar.thisMonth' : 'chart.radar.thisWeek');
  const previousLabel = t(isMonth ? 'chart.radar.previousMonth' : 'chart.radar.previous');

  const localizedData = data.map((d) => ({
    ...d,
    typeLabel: t(`type.${d.type}` as TranslationKey),
  }));

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[]; label?: string | number }) => {
    const { active, payload, label } = props;
    if (!active || !payload || !payload.length) return null;
    const items = payload as ReadonlyArray<{ name?: string; value?: number; color?: string }>;
    return (
      <div className="glass-card rounded-xl px-4 py-2 text-sm shadow-xl">
        <p className="font-semibold text-white mb-1">{label}</p>
        {items.map((p, i) => (
          <div key={p.name ?? i} className="flex items-center gap-2 text-gray-300">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="tabular-nums">
              {p.name === 'current' ? currentLabel : previousLabel}: {p.value}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2 }}
      className="glass-card rounded-2xl p-5 h-full flex flex-col"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-base font-semibold text-white">{t('chart.radar.title')}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{t(subtitleKey)}</p>
        </div>
      </div>

      <div className="flex-1 min-h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={localizedData} outerRadius="75%">
            <PolarGrid stroke="#30363D" />
            <PolarAngleAxis
              dataKey="typeLabel"
              stroke="#6b7280"
              tick={{ fill: '#9ca3af', fontSize: 11 }}
            />
            <Tooltip content={tooltip} />
            <Radar
              name="previous"
              dataKey="previous"
              stroke="#6b7280"
              fill="#6b7280"
              fillOpacity={0.15}
              strokeWidth={1.5}
            />
            <Radar
              name="current"
              dataKey="current"
              stroke="#00A99D"
              fill="#00A99D"
              fillOpacity={0.35}
              strokeWidth={2}
            />
            <Legend
              iconType="circle"
              wrapperStyle={{ fontSize: 11, color: '#9ca3af' }}
              formatter={(v) => (v === 'current' ? currentLabel : previousLabel)}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

export default RiskRadarChart;
