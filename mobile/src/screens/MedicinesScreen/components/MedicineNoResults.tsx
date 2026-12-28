/**
 * MedicineNoResults — Kayıtlı ilaç var ama süzgeç/arama hiçbirini göstermiyor.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { FilterMode } from '../hooks/useMedicinesController';

interface MedicineNoResultsProps {
  filterMode: FilterMode;
  searchQuery: string;
  onShowAll: () => void;
  colors: ThemeColors;
  language: string;
}

const FILTER_TITLES: Record<FilterMode, { tr: string; en: string }> = {
  all: { tr: 'İlaç bulunamadı', en: 'No medicines found' },
  active: { tr: 'Aktif ilaç yok', en: 'No active medicines' },
  inactive: { tr: 'Duraklatılan ilaç yok', en: 'No paused medicines' },
  lowStock: { tr: 'Stoku azalan ilaç yok', en: 'No medicines running low' },
};

export function MedicineNoResults({
  filterMode,
  searchQuery,
  onShowAll,
  colors,
  language,
}: MedicineNoResultsProps) {
  const lang = language === 'tr' ? 'tr' : 'en';
  const query = searchQuery.trim();
  const searchTitle = lang === 'tr' ? `"${query}" bulunamadı` : `No results for "${query}"`;

  return (
    <View style={styles.container} testID="medicines-no-results">
      <Text style={[styles.title, { color: colors.text }]} accessibilityLiveRegion="polite">
        {query ? searchTitle : FILTER_TITLES[filterMode][lang]}
      </Text>
      <ClinicalButton
        title={lang === 'tr' ? 'Tüm ilaçları göster' : 'Show all medicines'}
        onPress={onShowAll}
        variant="secondary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 16,
    gap: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
});
