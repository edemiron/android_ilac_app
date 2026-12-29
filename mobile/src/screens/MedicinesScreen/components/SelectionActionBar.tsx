import { StyleSheet, View } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';
import type { MedicinesCopy } from '../copy';

interface SelectionActionBarProps {
  selectedCount: number;
  copy: MedicinesCopy;
  onCancel: () => void;
  onDelete: () => void;
}

/** Seçim modunun eylemleri; listenin altında, sekme çubuğunun üstünde durur. */
export function SelectionActionBar({
  selectedCount,
  copy,
  onCancel,
  onDelete,
}: SelectionActionBarProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  return (
    <View
      style={[styles.bar, { backgroundColor: menu.groupSurface, borderTopColor: menu.hairline }]}
    >
      <ClinicalButton
        title={copy.cancel}
        onPress={onCancel}
        variant="secondary"
        style={styles.action}
      />
      <ClinicalButton
        title={copy.deleteSelected(selectedCount)}
        onPress={onDelete}
        variant="dangerOutline"
        icon="trash-outline"
        disabled={selectedCount === 0}
        style={styles.action}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Büyük yazıda düğmeler alt alta iner.
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  action: {
    flexGrow: 1,
    flexBasis: 140,
  },
});
