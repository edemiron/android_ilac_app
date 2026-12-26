/**
 * DayEye — gün sayısını içinde taşıyan "dolu göz" (haftalık doz şeridi ve ay takvimi).
 *
 * Seçiliyken vurgu renginde dolu yuvarlak, değilken çıplak sayı. `ring` boş halka çizer
 * (bugünü seçili değilken işaretlemek için). Yalnız görsel: rol ve durum üst düğmededir.
 * SelectionEye glif taşır, sayı taşımaz; ölçü ve renkler aynı menü belirteçlerinden gelir.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';

/** 7 sütunda 320dp'de bile gözün içine sığması için gün sayısının yazı ölçeği tavanı. */
const DAY_TEXT_MAX_FONT_SCALE = 1.5;

interface DayEyeProps {
  label: string;
  selected: boolean;
  /** Seçili değilken boş halka çiz (bugün). */
  ring?: boolean;
}

export function DayEye({ label, selected, ring = false }: DayEyeProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);

  return (
    <View
      // Zeminsizken düzleştirilmesin; yoksa Android'de dolunca köşe yarıçapı kaybolur.
      collapsable={false}
      style={[
        styles.eye,
        selected && { backgroundColor: menu.eyeFill },
        !selected && ring && { borderWidth: 2, borderColor: menu.eyeRing },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: selected ? menu.onEye : menu.label },
          selected && styles.labelSelected,
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={DAY_TEXT_MAX_FONT_SCALE}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  eye: {
    width: MENU.eye.day,
    height: MENU.eye.day,
    borderRadius: MENU.eye.day / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
  },
  labelSelected: {
    fontWeight: '700',
  },
});
