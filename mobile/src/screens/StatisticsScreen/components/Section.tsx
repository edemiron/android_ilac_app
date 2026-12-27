/**
 * StatisticsScreen — Section bileşeni.
 *
 * Sprint 6.1: StatisticsScreen.tsx (910 satir) modularizasyonu.
 * Sprint 107.2: ListSection primitive'i (variant=stats) kullanır.
 * Istatistik ekrani icin gruplanmis section wrapper.
 */

import React from 'react';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ListSection } from '../../../components/common/ListSection';
import { ThemeColors, useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';

interface SectionProps {
  /** Ionicons adı. */
  icon: string;
  title: string;
  children: React.ReactNode;
  /**
   * Sprint 107.2: ListSection tema'yı kendi yönetir — eski API uyumluluğu için
   * opsiyonel prop olarak bırakıldı (kullanılmıyor).
   */
  colors?: ThemeColors;
  isDark?: boolean;
}

export const Section: React.FC<SectionProps> = ({ icon, title, children }) => {
  const menu = getMenuColors(useTheme().colors);
  return (
    <ListSection
      variant="stats"
      icon={<Ionicons name={icon as never} size={20} color={menu.icon} />}
      title={title}
    >
      {children}
    </ListSection>
  );
};
