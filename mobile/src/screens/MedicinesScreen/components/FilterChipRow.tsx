import { ScrollView, StyleSheet } from 'react-native';
import { Chip } from '../../../components/common/Chip';
import type { MedicinesCopy } from '../copy';
import type { FilterMode } from '../types';

type Filter = Exclude<FilterMode, 'all'>;

const FILTERS: readonly Filter[] = ['active', 'inactive', 'lowStock'];

interface FilterChipRowProps {
  filterMode: FilterMode;
  counts: Record<Filter, number>;
  copy: MedicinesCopy;
  onToggle: (filter: Filter) => void;
}

/** Süzgeçler. Hiçbiri seçili değilken hepsi görünür; seçiliye yeniden dokunmak süzgeci kaldırır. */
export function FilterChipRow({ filterMode, counts, copy, onToggle }: FilterChipRowProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {FILTERS.map(filter => (
        <Chip
          key={filter}
          label={`${copy.filters[filter]} ${counts[filter]}`}
          accessibilityLabel={`${copy.filters[filter]}, ${counts[filter]}`}
          selected={filterMode === filter}
          onPress={() => onToggle(filter)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Çipler ekranın kenarına kadar kayar.
  scroll: {
    marginHorizontal: -16,
  },
  row: {
    paddingHorizontal: 16,
    gap: 8,
  },
});
