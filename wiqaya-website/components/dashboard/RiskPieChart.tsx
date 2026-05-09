import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { motion } from 'motion/react';
import { RiskSlice, TimeWindow } from '../../types';
import { RISK_COLORS } from '../../constants';
import { useLocale } from '../../lib/LocaleContext';
import { TranslationKey } from '../../lib/translations';

interface Props {
  data: RiskSlice[];
  window?: TimeWindow;
}

const LEVEL_KEY: Record<'Low' | 'Medium' | 'High', TranslationKey> = {
  Low: 'chart.risk.legend.low',
  Medium: 'chart.risk.legend.medium',
  High: 'chart.risk.legend.high',
};

const RiskPieChart: React.FC<Props> = ({ data, window = 'week' }) => {
  const { t } = useLocale();
  const total = data.reduce((s, d) => s + d.value, 0);
  const subtitleKey = window === 'month' ? 'chart.risk.subtitle.month' : 'chart.risk.subtitle';

  const renderTooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const { active, payload } = props;
    if (!active || !payload || !payload.length) return null;
    const item = payload[0] as { name: string; value: number };
    const pct = total ? Math.round((item.value / total) * 100) : 0;
    const levelKey = LEVEL_KEY[item.name as 'Low' | 'Medium' | 'High'];
    return (
      <div className="glass-card rounded-xl px-4 py-3 text-sm shadow-xl">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ background: RISK_COLORS[item.name as 'Low' | 'Medium' | 'High'] }}
          />
          <span className="font-semibold text-white">
            {levelKey ? t(levelKey) : item.name}
          </span>
        </div>
        <div className="mt-1 text-gray-300 tabular-nums">
          {item.value.toLocaleString()} {t('chart.risk.tooltip.postsSuffix')} · {pct}%
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.05 }}
      className="glass-card rounded-2xl p-5 h-full flex flex-col"
    >
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="text-base font-semibold text-white">{t('chart.risk.title')}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{t(subtitleKey)}</p>
        </div>
      </div>

      <div className="flex-1 relative min-h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={RISK_COLORS[entry.name]} />
              ))}
            </Pie>
            <Tooltip content={renderTooltip} cursor={{ fill: 'transparent' }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-3xl font-bold text-white tabular-nums">
            {total.toLocaleString()}
          </span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mt-1">
            {t('chart.risk.centerLabel')}
          </span>
        </div>
      </div>

      <div className="flex justify-center gap-4 mt-3 text-xs">
        {(['Low', 'Medium', 'High'] as const).map((k) => (
          <div key={k} className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: RISK_COLORS[k] }}
            />
            <span className="text-gray-400">{t(LEVEL_KEY[k])}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

export default RiskPieChart;
