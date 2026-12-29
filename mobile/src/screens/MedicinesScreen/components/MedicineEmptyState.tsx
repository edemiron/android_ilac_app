import { StyleSheet, Text, View } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { PillGlyph } from '../../../components/common/PillGlyph';
import { useTheme } from '../../../contexts/ThemeContext';
import { pillboxType } from '../../../theme/pillboxType';
import type { MedicinesCopy } from '../copy';
import type { FilterMode } from '../types';

const SAMPLE_PILLS = [
  { color: '#F7FAFB', form: 'tablet', dosage: '' },
  { color: '#EF5B5B', form: 'capsule', dosage: '' },
  { color: '#FFD76A', form: 'tablet', dosage: '' },
] as const;

interface MedicineEmptyStateProps {
  /** Kayıtlı ilaç var ama arama ya da süzgeç hiçbirini göstermiyor. */
  hasMedicines: boolean;
  filterMode: FilterMode;
  searchQuery: string;
  copy: MedicinesCopy;
  senior: boolean;
  onAddMedicine: () => void;
  onShowAll: () => void;
}

export function MedicineEmptyState({
  hasMedicines,
  filterMode,
  searchQuery,
  copy,
  senior,
  onAddMedicine,
  onShowAll,
}: MedicineEmptyStateProps) {
  const { colors } = useTheme();
  const { title, text } = hasMedicines
    ? copy.noResults(filterMode, searchQuery.trim())
    : { title: copy.emptyTitle, text: copy.emptyText };

  return (
    <View style={styles.container} testID="medicines-empty">
      {!hasMedicines && (
        <View style={styles.pills}>
          {SAMPLE_PILLS.map(pill => (
            <PillGlyph key={pill.color} medicine={pill} size={64} />
          ))}
        </View>
      )}
      <View style={styles.texts}>
        <Text
          style={[pillboxType(22, senior), styles.title, { color: colors.text }]}
          accessibilityRole="header"
        >
          {title}
        </Text>
        <Text style={[pillboxType(17, senior), styles.text, { color: colors.textSecondary }]}>
          {text}
        </Text>
      </View>
      {hasMedicines ? (
        <ClinicalButton title={copy.showAll} onPress={onShowAll} variant="secondary" />
      ) : (
        <ClinicalButton title={copy.add} onPress={onAddMedicine} icon="add" size="lg" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 20,
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  pills: {
    flexDirection: 'row',
    gap: 6,
  },
  texts: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  text: {
    textAlign: 'center',
  },
});
