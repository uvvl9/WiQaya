import React from 'react';
import { motion } from 'motion/react';

interface Props {
  title: string;
  value: string;
  sublabel?: string;
  accent?: string;
  icon: React.ReactNode;
  delay?: number;
}

const KPICard: React.FC<Props> = ({ title, value, sublabel, accent = '#00A99D', icon, delay = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="glass-card relative overflow-hidden rounded-2xl p-5 group"
    >
      <div
        className="absolute -top-16 -right-16 w-40 h-40 rounded-full opacity-20 blur-3xl group-hover:opacity-40 transition-opacity"
        style={{ background: accent }}
      />
      <div className="flex items-start justify-between relative z-10">
        <div className="flex-1">
          <p className="text-xs uppercase tracking-[0.15em] text-gray-400 font-medium">
            {title}
          </p>
          <p className="text-4xl font-bold text-white mt-3 tabular-nums">{value}</p>
          {sublabel && (
            <p className="text-xs text-gray-500 mt-2">{sublabel}</p>
          )}
        </div>
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${accent}22`, color: accent }}
        >
          {icon}
        </div>
      </div>
    </motion.div>
  );
};

export default KPICard;
