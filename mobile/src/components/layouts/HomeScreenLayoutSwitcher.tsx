/**
 * HomeScreenLayoutSwitcher — Sprint 58.5 + 62 + 78.
 *
 * useUserProfile hook'undan layout tercihini okur, uygun layout component'ini render eder.
 * Layout A (Detaylı) CircularProgress + stat tiles + streak; Layout B (Sade) kompakt görünüm.
 * Sprint 62: Layout A↔B geçişinde LayoutAnimation (RN built-in) ile crossfade.
 */

import React, { useEffect, useRef } from 'react';
import { LayoutAnimation, Platform, UIManager, View } from 'react-native';
import { useUserProfile } from '../../hooks/useUserProfile';
import { HomeScreenLayoutA } from './HomeScreenLayoutA';
import { HomeScreenLayoutB } from './HomeScreenLayoutB';
import { SkeletonListItem } from '../common/SkeletonListItem';
import { spacing } from '../../theme/tokens';
import { configureLayoutAnimation } from '../../utils/reduceMotion';
import type { TodayReminder } from '../../screens/HomeScreen/types';
import type { Medicine } from '../../types';
import type { MiniChartDatum } from '../common/MiniChart';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const LAYOUT_ANIMATION_CONFIG = {
  duration: 300,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
    duration: 300,
  },
  update: {
    type: LayoutAnimation.Types.spring,
    springDamping: 0.7,
    duration: 300,
  },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
    duration: 200,
  },
};

interface SwitcherProps {
  /** Sprint 99: LayoutB Header için selamlama metni. */
  greeting: string;
  /** Sprint 99: LayoutB Header için dinamik tarih metni. */
  dynamicDate: string;
  /** Sprint 104.4: UserAvatar için displayName (AuthContext'ten). */
  displayName?: string;
  reminder?: TodayReminder;
  reminders?: TodayReminder[];
  adherence?: number;
  streak?: number;
  completedCount?: number;
  totalCount?: number;
  remainingCount?: number;
  lowStockMedicines?: Medicine[];
  /** Sprint 99: lowStockMedicines.length yerine explicit sayı. */
  lowStockCount?: number;
  miniChartData?: MiniChartDatum[];
  isPremium?: boolean;
  onTake?: () => void;
  onSnooze?: (minutes: number) => void;
  onSkip?: () => void;
  onAddPress?: () => void;
  onLowStockPress?: () => void;
  /** Sprint 99: LayoutB "Tümü >" link için MedicinesScreen navigate. */
  onSeeAllMedicines?: () => void;
}

export function HomeScreenLayoutSwitcher({
  greeting,
  dynamicDate,
  displayName,
  reminder,
  reminders = [],
  adherence = 0,
  streak = 0,
  completedCount = 0,
  totalCount = 0,
  remainingCount = 0,
  lowStockMedicines = [],
  lowStockCount,
  miniChartData = [],
  isPremium = false,
  onTake,
  onSnooze,
  onSkip,
  onAddPress,
  onLowStockPress,
  onSeeAllMedicines,
}: SwitcherProps) {
  const { profile, isLoading } = useUserProfile();
  const previousLayoutRef = useRef<string | null>(null);

  // Sprint 62: Layout değişiminde animasyon (ilk mount hariç)
  useEffect(() => {
    if (previousLayoutRef.current !== null && previousLayoutRef.current !== profile.layout) {
      configureLayoutAnimation(LAYOUT_ANIMATION_CONFIG);
    }
    previousLayoutRef.current = profile.layout;
  }, [profile.layout]);

  if (isLoading) {
    return (
      <View style={{ padding: spacing.lg }}>
        <SkeletonListItem variant="medicine-row" showAvatar lines={2} />
        <SkeletonListItem variant="medicine-row" showAvatar lines={2} />
        <SkeletonListItem variant="medicine-row" showAvatar lines={2} />
        <SkeletonListItem variant="medicine-row" showAvatar lines={2} />
        <SkeletonListItem variant="medicine-row" showAvatar lines={2} />
      </View>
    );
  }

  // Sprint 78: A = Detaylı (7 kart LayoutB), B = Sade (kompakt LayoutA)
  if (profile.layout === 'A') {
    return (
      <HomeScreenLayoutB
        greeting={greeting}
        dynamicDate={dynamicDate}
        displayName={displayName}
        reminder={reminder}
        reminders={reminders}
        streak={streak}
        completedCount={completedCount}
        totalCount={totalCount}
        remainingCount={remainingCount}
        lowStockMedicines={lowStockMedicines}
        lowStockCount={lowStockCount}
        miniChartData={miniChartData}
        isPremium={isPremium}
        onTake={onTake}
        onSnooze={onSnooze}
        onSkip={onSkip}
        onAddPress={onAddPress}
        onLowStockPress={onLowStockPress}
        onSeeAllMedicines={onSeeAllMedicines}
      />
    );
  }

  return (
    <HomeScreenLayoutA
      reminder={reminder}
      reminders={reminders}
      adherence={adherence}
      streak={streak}
      completedCount={completedCount}
      totalCount={totalCount}
      remainingCount={remainingCount}
      onAddPress={onAddPress}
    />
  );
}
