import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { SectionHeading } from '../../../components/common/SectionHeading';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';
import type { Medicine } from '../../../types';
import { MedicineRow, type MedicineRowProps } from './MedicineRow';

interface MedicineGroupProps extends Omit<MedicineRowProps, 'medicine' | 'times' | 'selected'> {
  /** Listede tek grup varsa başlık yazılmaz. */
  title?: string;
  medicines: Medicine[];
  timesOf: (medicineId: string) => string[];
  /** Seçim modu kapalıysa `null`. */
  selectedIds: ReadonlySet<string> | null;
}

export function MedicineGroup({
  title,
  medicines,
  timesOf,
  selectedIds,
  ...row
}: MedicineGroupProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isSelected = (medicine: Medicine) => !!selectedIds?.has(medicine.id);

  return (
    <View>
      {title && <SectionHeading title={title} senior={row.senior} />}
      <View
        style={[styles.group, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
      >
        {medicines.map((medicine, index) => (
          <Fragment key={medicine.id}>
            {index > 0 && (
              <View
                // Seçili iki komşu arasında zemin kesilmez.
                style={
                  isSelected(medicine) &&
                  isSelected(medicines[index - 1]) && { backgroundColor: menu.selectedSurface }
                }
              >
                <View style={[styles.divider, { backgroundColor: menu.hairline }]} />
              </View>
            )}
            <MedicineRow
              {...row}
              medicine={medicine}
              times={timesOf(medicine.id)}
              selected={selectedIds?.has(medicine.id)}
            />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
  },
});
