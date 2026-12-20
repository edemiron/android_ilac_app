/**
 * FilterChipRow — İlaç listesi filtre çipleri (Tümü, Aktif, Pasif, Stok Az)
 *
 * 2026 Modern Segmented Filter Design:
 * - İkonik & Sayaçlı Kapsül Tasarımı
 * - Seçili durumda parlayan aktif durum vurgusu
 * - Akıcı yatay kaydırma desteği
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { FilterMode } from '../hooks/useMedicinesController';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';

/** Kısa sayaç rozeti metni için en küçük boyut. */
const BADGE_FONT_SIZE = 12;

interface FilterChipRowProps {
  filterMode: FilterMode;
  onSelectFilter: (mode: FilterMode) => void;
  colors: ThemeColors;
  language: string;
  isDark?: boolean;
  counts?: {
    all: number;
    active: number;
    inactive: number;
    lowStock: number;
  };
}

export function FilterChipRow({
  filterMode,
  onSelectFilter,
  colors,
  language,
  isDark,
  counts,
}: FilterChipRowProps) {
  const tr = language === 'tr';

  const modes: {
    key: FilterMode;
    label: string;
    icon: string;
    count?: number;
    alertColor?: string;
  }[] = [
    {
      key: 'all',
      label: tr ? 'Tümü' : 'All',
      icon: 'format-list-bulleted',
      count: counts?.all,
    },
    {
      key: 'active',
      label: tr ? 'Aktif' : 'Active',
      icon: 'check-circle-outline',
      count: counts?.active,
      alertColor: colors.success || '#10B981',
    },
    {
      key: 'inactive',
      label: tr ? 'Pasif' : 'Inactive',
      icon: 'pause-circle-outline',
      count: counts?.inactive,
    },
    {
      key: 'lowStock',
      label: tr ? 'Stok Az' : 'Low Stock',
      icon: 'alert-circle-outline',
      count: counts?.lowStock,
      alertColor: colors.error || '#EF4444',
    },
  ];

  return (
    <View style={styles.wrapper} accessibilityRole="radiogroup">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChipRow}
      >
        {modes.map(item => {
          const isSelected = filterMode === item.key;
          const showCount = typeof item.count === 'number';

          return (
            <TouchableOpacity
              key={item.key}
              style={styles.filterChipTouch}
              onPress={() => onSelectFilter(item.key)}
              activeOpacity={0.75}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={`${item.label}${showCount ? `, ${item.count}` : ''}`}
            >
              {/* Gorsel kapsul ic View'de; dokunma kabi (48dp) seffaf dis kapta */}
              <View
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSelected
                      ? colors.primary
                      : isDark
                        ? 'rgba(30, 41, 59, 0.7)'
                        : colors.surfaceContainerLow || '#F1F5F9',
                    borderColor: isSelected ? colors.primary : `${colors.border}60`,
                    shadowColor: isSelected ? colors.primary : '#000',
                    shadowOpacity: isSelected ? 0.25 : 0.03,
                    elevation: isSelected ? 3 : 0,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={item.icon}
                  size={15}
                  color={
                    isSelected
                      ? colors.textOnPrimary
                      : item.key === 'lowStock' && (item.count ?? 0) > 0
                        ? colors.error || '#EF4444'
                        : colors.textMuted
                  }
                />
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color: isSelected ? colors.textOnPrimary : colors.text,
                      fontWeight: isSelected ? '700' : '600',
                    },
                  ]}
                >
                  {item.label}
                </Text>

                {showCount && (
                  <View
                    style={[
                      styles.countBadge,
                      {
                        backgroundColor: isSelected
                          ? 'rgba(255, 255, 255, 0.25)'
                          : isDark
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.06)',
                      },
                      item.key === 'lowStock' &&
                        (item.count ?? 0) > 0 &&
                        !isSelected && {
                          backgroundColor: `${colors.error}20`,
                        },
                    ]}
                  >
                    <Text
                      style={[
                        styles.countBadgeText,
                        {
                          color: isSelected
                            ? colors.textOnPrimary
                            : item.key === 'lowStock' && (item.count ?? 0) > 0
                              ? colors.error || '#EF4444'
                              : colors.textMuted,
                        },
                      ]}
                    >
                      {item.count}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 0,
  },
  filterChipRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    gap: 5,
    alignItems: 'center',
  },
  filterChipTouch: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
  },
  filterChipText: {
    fontSize: MIN_FONT_SIZE,
    letterSpacing: -0.2,
  },
  countBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 9,
    minWidth: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
});
