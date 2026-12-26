/**
 * SelectionActionBar — Çoklu seçim modunda seçili öğeleri silme eylem çubuğu
 *
 * "Dolu Göz" dili: eylem köşeli düğmedir (`ClinicalButton`), yıkıcı eylem `danger`.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';

interface SelectionActionBarProps {
  selectedCount: number;
  onDeleteSelected: () => void;
  colors: ThemeColors;
  language: string;
}

export function SelectionActionBar({
  selectedCount,
  onDeleteSelected,
  colors,
  language,
}: SelectionActionBarProps) {
  const insets = useSafeAreaInsets();
  if (selectedCount <= 0) return null;

  const menu = getMenuColors(colors);

  return (
    <View
      style={[
        styles.selectionActionBar,
        {
          backgroundColor: menu.groupSurface,
          borderTopColor: menu.hairline,
          // Mutlak konumlu çubuk üst SafeAreaView'in dolgusunu görmez: alt boşluğu kendisi ekler.
          paddingBottom: Math.max(insets.bottom, 12) + 12,
        },
      ]}
    >
      <ClinicalButton
        title={language === 'tr' ? `${selectedCount} ilacı sil` : `Delete ${selectedCount}`}
        accessibilityLabel={
          language === 'tr'
            ? `Seçili ${selectedCount} ilacı sil`
            : `Delete ${selectedCount} selected ${selectedCount === 1 ? 'medicine' : 'medicines'}`
        }
        onPress={onDeleteSelected}
        variant="dangerOutline"
        icon="trash-outline"
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  selectionActionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
