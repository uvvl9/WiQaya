import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { motion } from 'motion/react';
import { ContentType, TypeCount, TimeWindow } from '../../types';
import { TYPE_COLORS } from '../../constants';
import { useLocale } from '../../lib/LocaleContext';
import { TranslationKey } from '../../lib/translations';

interface Props {
  data: TypeCount[];
  window?: TimeWindow;
  selectedType?: ContentType | null;
}

const TypeBarChart: React.FC<Props> = ({ data, window = 'week', selectedType = null }) => {
  const { t } = useLocale();
  const subtitleKey = window === 'month' ? 'chart.types.subtitle.month' : 'chart.types.subtitle';

  const localizedData = data.map((d) => ({
    ...d,
    displayName: t(`type.${d.name}` as TranslationKey),
  }));

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const { active, payload } = props;
    if (!active || !payload || !payload.length) return null;
    const d = (payload[0] as { payload: { name: TypeCount['name']; count: number; displayName: string } }).payload;
    return (
      <div className="glass-card rounded-xl px-4 py-2 text-sm shadow-xl">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ background: TYPE_COLORS[d.name] }}
          />
          <span className="font-semibold text-white">{d.displayName}</span>
        </div>
        <p className="text-gray-300 tabular-nums mt-0.5">
          {d.count} {t('chart.types.tooltip.flagged')}
        </p>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.15 }}
      className="glass-card rounded-2xl p-5 h-full flex flex-col"
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-base font-semibold text-white">{t('chart.types.title')}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{t(subtitleKey)}</p>
        </div>
      </div>

      <div className="flex-1 min-h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={localizedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="#30363D" strokeDasharray="3 6" vertical={false} />
            <XAxis
              dataKey="displayName"
              stroke="#6b7280"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#6b7280"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip content={tooltip} cursor={{ fill: 'rgba(0, 169, 157, 0.06)' }} />
            <Bar dataKey="count" radius={[8, 8, 0, 0]}>
              {localizedData.map((entry) => {
                const dimmed = selectedType !== null && entry.name !== selectedType;
                return (
                  <Cell
                    key={entry.name}
                    fill={TYPE_COLORS[entry.name]}
                    fillOpacity={dimmed ? 0.25 : 1}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

export default TypeBarChart;
