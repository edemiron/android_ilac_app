/**
 * AdvancedOptionsAccordion — Gelişmiş Seçenekler İçe Açılır Çekmecesi
 *
 * Kullanıcının isteğe bağlı olarak açabileceği; Kullanım Takvimi/Kür,
 * İlaç Fotoğrafı, Kategori, Renk, Özel Titreşim ve Stok/SKT alanlarını barındırır.
 * Varsayılan olarak kapalıdır; form boyunu %60 kısaltarak bilişsel yükü sıfırlar.
 */

import React, { useState, useMemo } from 'react';
import { View, StyleSheet, Platform, UIManager } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { configureLayoutAnimation } from '../../../utils/reduceMotion';
import { getMenuColors, MENU } from '../../../theme/menu';
import { SettingRow } from '../../../components/settings/SettingRow';
import type { MedicineCategory, ScheduleType } from '../../../types';
import type { AddMedicineFormState } from '../../../types/addMedicine.types';
import {
  ScheduleSelector,
  ImagePickerSection,
  ColorPicker,
  AdvancedSettingsSection,
  StockSection,
  ExpirySection,
} from '../../../components/addMedicine';

if (
  Platform?.OS === 'android' &&
  UIManager &&
  typeof UIManager.setLayoutAnimationEnabledExperimental === 'function'
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface AdvancedOptionsAccordionProps {
  formState: AddMedicineFormState;
  isEditing: boolean;
  scheduleType: ScheduleType;
  specificDays: number[];
  intervalDays: number;
  cycleDaysOn: number;
  cycleDaysOff: number;
  endDate: string | null;
  onScheduleTypeChange: (type: ScheduleType) => void;
  onSpecificDaysChange: (days: number[]) => void;
  onIntervalDaysChange: (interval: number) => void;
  onCycleChange: (on: number, off: number) => void;
  onEndDateChange: (date: string | null) => void;
  imageUri?: string;
  onImageChange: (uri?: string) => void;
  selectedColor: string;
  onColorChange: (color: string) => void;
  category?: MedicineCategory;
  onCategoryChange: (category: MedicineCategory) => void;
  onVibrationPatternChange: (pattern: 'default' | 'heartbeat' | 'urgent' | 'soft') => void;
  onIsCriticalChange?: (isCritical: boolean) => void;
  stockEnabled: boolean;
  stockCount: number;
  stockThreshold: number;
  stockUnit: string;
  onStockEnabledChange: (enabled: boolean) => void;
  onStockCountChange: (count: number) => void;
  onStockThresholdChange: (threshold: number) => void;
  onStockUnitChange: (unit: string) => void;
  expiryDate: string | null;
  expiryReminderDays: number;
  onExpiryDateChange: (date: string | null) => void;
  onExpiryReminderDaysChange: (days: number) => void;
  colors: ThemeColors;
  language: 'tr' | 'en';
  labelExpiry: string;
}

export function AdvancedOptionsAccordion({
  formState,
  isEditing,
  scheduleType,
  specificDays,
  intervalDays,
  cycleDaysOn,
  cycleDaysOff,
  endDate,
  onScheduleTypeChange,
  onSpecificDaysChange,
  onIntervalDaysChange,
  onCycleChange,
  onEndDateChange,
  imageUri,
  onImageChange,
  selectedColor,
  onColorChange,
  category,
  onCategoryChange,
  onVibrationPatternChange,
  onIsCriticalChange,
  stockEnabled,
  stockCount,
  stockThreshold,
  stockUnit,
  onStockEnabledChange,
  onStockCountChange,
  onStockThresholdChange,
  onStockUnitChange,
  expiryDate,
  expiryReminderDays,
  onExpiryDateChange,
  onExpiryReminderDaysChange,
  colors,
  language,
  labelExpiry,
}: AdvancedOptionsAccordionProps) {
  // Aktif gelişmiş özellik sayısı hesaplaması
  const activeCount = useMemo(() => {
    let count = 0;
    if (scheduleType !== 'daily' || endDate !== null) count++;
    if (imageUri) count++;
    if (category) count++;
    if (formState.vibrationPattern && formState.vibrationPattern !== 'default') count++;
    if (stockEnabled) count++;
    if (expiryDate) count++;
    return count;
  }, [
    scheduleType,
    endDate,
    imageUri,
    category,
    formState.vibrationPattern,
    stockEnabled,
    expiryDate,
  ]);

  // Düzenleme modunda aktif ayar varsa açık başlasın, yoksa kapalı
  const [isExpanded, setIsExpanded] = useState<boolean>(() => isEditing && activeCount > 0);

  const toggleAccordion = () => {
    try {
      configureLayoutAnimation();
    } catch {
      // Ignore animation errors in testing environments
    }
    setIsExpanded(prev => !prev);
  };

  const isTr = language === 'tr';
  const menu = getMenuColors(colors);

  return (
    <View
      style={[styles.container, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
    >
      {/* Akordiyon başlığı: tek istisna olarak satır içinde açılan bölüm (ayar satırı görünümü).
          Açık/kapalı durumu SettingRow'un chevron yönünden `expanded` olarak bildirilir. */}
      <View style={styles.headerBody}>
        <SettingRow
          icon="options"
          label={isTr ? 'Gelişmiş seçenekler' : 'Advanced options'}
          description={
            isTr
              ? 'İsteğe bağlı: kür, fotoğraf, kategori, stok ve titreşim'
              : 'Optional: course, photo, category, stock and vibration'
          }
          value={activeCount > 0 ? `${activeCount} ${isTr ? 'aktif' : 'active'}` : undefined}
          onPress={toggleAccordion}
          showChevron
          chevronDirection={isExpanded ? 'up' : 'down'}
        />
      </View>

      {/* Akordiyon İçeriği */}
      {isExpanded && (
        <View style={[styles.contentContainer, { borderTopColor: menu.hairline }]}>
          {/* 1. Kullanım takvimi ve bitiş tarihi (kür) */}
          <View style={styles.sectionDivider}>
            <ScheduleSelector
              scheduleType={scheduleType}
              specificDays={specificDays}
              intervalDays={intervalDays}
              cycleDaysOn={cycleDaysOn}
              cycleDaysOff={cycleDaysOff}
              endDate={endDate}
              onScheduleTypeChange={onScheduleTypeChange}
              onSpecificDaysChange={onSpecificDaysChange}
              onIntervalDaysChange={onIntervalDaysChange}
              onCycleChange={onCycleChange}
              onEndDateChange={onEndDateChange}
              colors={colors}
            />
          </View>

          {/* 2. İlaç Fotoğrafı */}
          <View style={styles.sectionDivider}>
            <ImagePickerSection
              imageUri={imageUri}
              onImageChange={onImageChange}
              label={isTr ? 'İlaç fotoğrafı' : 'Medicine photo'}
              colors={colors}
              language={language}
            />
          </View>

          {/* 3. Kategori ve Renk Seçimi */}
          <View style={styles.sectionDivider}>
            <ColorPicker
              value={selectedColor}
              onSelect={onColorChange}
              category={category}
              onCategorySelect={onCategoryChange}
              label={isTr ? 'Kategori ve tema rengi' : 'Category and theme color'}
              colors={colors}
            />
          </View>

          {/* 4. Gelişmiş Titreşim & Alarm */}
          <View style={styles.sectionDivider}>
            <AdvancedSettingsSection
              formState={formState}
              onVibrationPatternChange={onVibrationPatternChange}
              onIsCriticalChange={onIsCriticalChange}
              label={isTr ? 'Özel titreşim ve hayati alarm' : 'Custom vibration and critical alarm'}
              colors={colors}
              language={language}
            />
          </View>

          {/* 5. Stok Takibi */}
          <View style={styles.sectionDivider}>
            <StockSection
              enabled={stockEnabled}
              count={stockCount}
              threshold={stockThreshold}
              unit={stockUnit}
              onEnabledChange={onStockEnabledChange}
              onCountChange={onStockCountChange}
              onThresholdChange={onStockThresholdChange}
              onUnitChange={onStockUnitChange}
              label={isTr ? 'Stok takibi' : 'Stock tracking'}
              colors={colors}
              language={language}
            />
          </View>

          {/* 6. Son Kullanma Tarihi */}
          <View style={styles.sectionDivider}>
            <ExpirySection
              expiryDate={expiryDate}
              expiryReminderDays={expiryReminderDays}
              onExpiryDateChange={onExpiryDateChange}
              onReminderDaysChange={onExpiryReminderDaysChange}
              label={labelExpiry}
              colors={colors}
              language={language}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: MENU.radius.group,
    marginBottom: 16,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  // SettingRow kendi üst ayırıcısını çizer; ilk satırınki kartın kenarında gizlenir.
  headerBody: {
    marginTop: -1,
  },
  contentContainer: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sectionDivider: {
    marginTop: 12,
  },
});
