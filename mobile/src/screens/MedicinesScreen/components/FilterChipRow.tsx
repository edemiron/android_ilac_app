/**
 * FilterChipRow — İlaç listesi filtre çipleri (Tümü, Aktif, Pasif, Stok az)
 *
 * "Dolu Göz" menü dili: tek seçimli filtre ortak `Chip` ile çizilir; sayı etikete yazılır
 * ("Tümü 5"). Satır yatay kayar, böylece büyük yazıda çipler sarmaz.
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Chip } from '../../../components/common/Chip';
import { spacing } from '../../../theme/tokens';
import type { FilterMode } from '../hooks/useMedicinesController';

interface FilterChipRowProps {
  filterMode: FilterMode;
  onSelectFilter: (mode: FilterMode) => void;
  language: string;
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
  language,
  counts,
}: FilterChipRowProps) {
  const tr = language === 'tr';

  const modes: { key: FilterMode; label: string; count?: number }[] = [
    { key: 'all', label: tr ? 'Tümü' : 'All', count: counts?.all },
    { key: 'active', label: tr ? 'Aktif' : 'Active', count: counts?.active },
    { key: 'inactive', label: tr ? 'Pasif' : 'Inactive', count: counts?.inactive },
    { key: 'lowStock', label: tr ? 'Stok az' : 'Low stock', count: counts?.lowStock },
  ];

  return (
    <View style={styles.wrapper} accessibilityRole="radiogroup">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChipRow}
      >
        {modes.map(item => {
          const showCount = typeof item.count === 'number';
          return (
            <Chip
              key={item.key}
              label={showCount ? `${item.label} ${item.count}` : item.label}
              accessibilityLabel={showCount ? `${item.label}, ${item.count}` : item.label}
              selected={filterMode === item.key}
              onPress={() => onSelectFilter(item.key)}
              role="radio"
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  filterChipRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
});
