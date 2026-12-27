/**
 * MedicineNoResults — Kayıtlı ilaç var ama süzgeç/arama hiçbirini göstermiyor.
 */

import React from 'react';
import { View } from 'react-native';
import { EmptyState } from '../../../components/common/EmptyState';
import type { FilterMode } from '../hooks/useMedicinesController';

interface MedicineNoResultsProps {
  filterMode: FilterMode;
  searchQuery: string;
  onShowAll: () => void;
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
  language,
}: MedicineNoResultsProps) {
  const lang = language === 'tr' ? 'tr' : 'en';
  const query = searchQuery.trim();
  const searchTitle = lang === 'tr' ? `"${query}" bulunamadı` : `No results for "${query}"`;

  return (
    <View accessibilityLiveRegion="polite">
      <EmptyState
        variant="simple"
        title={query ? searchTitle : FILTER_TITLES[filterMode][lang]}
        actionLabel={lang === 'tr' ? 'Tüm ilaçları göster' : 'Show all medicines'}
        onAction={onShowAll}
        testID="medicines-no-results"
      />
    </View>
  );
}
