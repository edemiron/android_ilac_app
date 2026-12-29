import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ThemeColors } from '../../contexts/ThemeContext';
import { formatStockCount, normalizeStockCount, parseStockCount } from '../../domain/doseStock';
import { MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { Chip } from '../common/Chip';
import { ToggleRow } from '../../components/common/ToggleRow';

interface StockSectionProps {
  enabled: boolean;
  count: number;
  threshold: number;
  unit: string;
  onEnabledChange: (enabled: boolean) => void;
  onCountChange: (count: number) => void;
  onThresholdChange: (threshold: number) => void;
  onUnitChange: (unit: string) => void;
  label: string;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

const STOCK_UNITS = [
  { value: 'tablet', labelTr: 'Tablet', labelEn: 'Tablet' },
  { value: 'kapsul', labelTr: 'Kapsül', labelEn: 'Capsule' },
  { value: 'damla', labelTr: 'Damla', labelEn: 'Drop' },
];

export function StockSection({
  enabled,
  count,
  threshold,
  unit,
  onEnabledChange,
  onCountChange,
  onThresholdChange,
  onUnitChange,
  label,
  colors,
  language,
}: StockSectionProps) {
  const styles = createStyles(colors);
  // Yazılırken metin olduğu gibi durur: "9," hemen sayıya çevrilirse "9,5" yazılamaz.
  const [draft, setDraft] = useState<string | null>(null);
  const stepCount = (step: number) => {
    setDraft(null);
    onCountChange(normalizeStockCount(count + step));
  };
  const menu = getMenuColors(colors);
  // Adım düğmeleri eylemdir: köşeli, tek ton (seçili görünümü yalnız gözde).
  const stepBtnStyle = [styles.stepBtn, { backgroundColor: menu.headerAction }];

  return (
    <View style={styles.container}>
      <ToggleRow
        style={styles.header}
        value={enabled}
        onValueChange={onEnabledChange}
        label={label}
      >
        <Text style={styles.label}>{label}</Text>
      </ToggleRow>

      {enabled && (
        <View style={styles.content}>
          {/* Satır 1: Birim Seçimi (Tablet / Kapsül / Damla) */}
          <View style={styles.unitRow} accessibilityRole="radiogroup">
            {STOCK_UNITS.map(u => (
              <Chip
                key={u.value}
                label={language === 'tr' ? u.labelTr : u.labelEn}
                selected={unit === u.value}
                role="radio"
                onPress={() => onUnitChange(u.value)}
              />
            ))}
          </View>

          {/* Satır 2: Stok Miktarı */}
          <View style={styles.stockRow}>
            <TouchableOpacity
              style={stepBtnStyle}
              onPress={() => stepCount(-10)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                language === 'tr' ? 'Stok adedini 10 azalt' : 'Decrease stock by 10'
              }
            >
              <Text style={[styles.stepBtnText, { color: menu.label }]}>-10</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={stepBtnStyle}
              onPress={() => stepCount(-1)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Stok adedini azalt"
            >
              <Ionicons name="remove" size={MENU.icon.row} color={menu.label} />
            </TouchableOpacity>

            <View style={[styles.countBox, { borderColor: menu.outline }]}>
              <TextInput
                style={[styles.countInput, { color: colors.text }]}
                value={draft ?? formatStockCount(count, language)}
                onChangeText={text => {
                  const typed = parseStockCount(text);
                  if (typed === null) return;
                  setDraft(text);
                  onCountChange(typed);
                }}
                onBlur={() => setDraft(null)}
                keyboardType="numeric"
                maxLength={7}
                selectTextOnFocus
              />
            </View>

            <TouchableOpacity
              style={stepBtnStyle}
              onPress={() => stepCount(1)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Stok adedini artır"
            >
              <Ionicons name="add" size={MENU.icon.row} color={menu.label} />
            </TouchableOpacity>

            <TouchableOpacity
              style={stepBtnStyle}
              onPress={() => stepCount(10)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                language === 'tr' ? 'Stok adedini 10 artır' : 'Increase stock by 10'
              }
            >
              <Text style={[styles.stepBtnText, { color: menu.label }]}>+10</Text>
            </TouchableOpacity>
          </View>

          {/* Satır 3: Uyarı Eşiği */}
          <View
            style={[
              styles.warningRow,
              { backgroundColor: colors.background, borderColor: menu.hairline },
            ]}
          >
            <Ionicons name="alert-circle-outline" size={MENU.icon.row} color={menu.icon} />
            <Text style={[styles.warningLabel, { color: colors.textSecondary }]}>
              {language === 'tr' ? 'Uyarı eşiği:' : 'Alert threshold:'}
            </Text>
            <View style={styles.thresholdControls}>
              <TouchableOpacity
                style={[styles.thresholdBtn, { borderColor: menu.outline }]}
                onPress={() => onThresholdChange(Math.max(1, threshold - 1))}
                accessibilityRole="button"
                accessibilityLabel="Uyarı eşiğini azalt"
              >
                <Ionicons name="remove" size={18} color={menu.label} />
              </TouchableOpacity>
              <Text style={[styles.thresholdValue, { color: colors.text }]}>{threshold}</Text>
              <TouchableOpacity
                style={[styles.thresholdBtn, { borderColor: menu.outline }]}
                onPress={() => onThresholdChange(threshold + 1)}
                accessibilityRole="button"
                accessibilityLabel="Uyarı eşiğini artır"
              >
                <Ionicons name="add" size={18} color={menu.label} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      marginTop: 20,
      backgroundColor: colors.surface,
      borderRadius: MENU.radius.group,
      padding: 16,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      // Tüm başlık satırı dokunulabilir (ToggleRow); satır 48dp'den küçük kalmasın.
      minHeight: MIN_TOUCH_TARGET,
    },
    label: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '600',
      flexShrink: 1,
      color: colors.text,
    },
    content: {
      marginTop: 16,
      gap: 16,
    },
    // Satır 1: Birim Seçimi
    unitRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    // Satır 2: Stok Miktarı
    stockRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    stepBtn: {
      width: 48,
      height: 48,
      borderRadius: MENU.radius.action,
      justifyContent: 'center',
      alignItems: 'center',
    },
    stepBtnText: {
      fontSize: 14,
      fontWeight: '700',
    },
    countBox: {
      borderWidth: 1,
      borderRadius: MENU.radius.action,
      paddingHorizontal: 16,
      paddingVertical: 8,
      minWidth: 90,
      alignItems: 'center',
    },
    countInput: {
      fontSize: 28,
      fontWeight: '800',
      textAlign: 'center',
      padding: 0,
      minWidth: 60,
    },
    // Satır 3: Uyarı Eşiği
    warningRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: MENU.radius.tile,
      borderWidth: 1,
      gap: 10,
    },
    warningLabel: {
      fontSize: 14,
      fontWeight: '500',
      flex: 1,
    },
    thresholdControls: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    // Gerçek kap 48x48dp (32x32 idi).
    thresholdBtn: {
      width: MIN_TOUCH_TARGET,
      height: MIN_TOUCH_TARGET,
      borderRadius: MENU.radius.action,
      borderWidth: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'transparent',
    },
    thresholdValue: {
      fontSize: 18,
      fontWeight: '700',
      minWidth: 28,
      textAlign: 'center',
    },
  });
