import React from 'react';
import { motion } from 'motion/react';
import { Page } from '../types';
import { useLocale } from '../lib/LocaleContext';
import { useTheme } from '../lib/ThemeContext';

interface Props {
  onNavigate: (page: Page) => void;
}

const BrandButton: React.FC<Props> = ({ onNavigate }) => {
  const { t } = useLocale();
  const { theme } = useTheme();

  const baseColor = theme === 'dark' ? '#ffffff' : '#111827';

  return (
    <motion.button
      onClick={() => onNavigate('Landing')}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      style={{ color: baseColor, insetInlineStart: '1rem' }}
      whileHover={{ color: '#00A99D', x: 6 }}
      className="fixed top-4 z-50 text-xl font-black tracking-tight"
    >
      {t('nav.brand')}
    </motion.button>
  );
};

export default BrandButton;
