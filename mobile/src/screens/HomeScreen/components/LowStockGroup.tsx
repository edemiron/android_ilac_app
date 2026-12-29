import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PillGlyph } from '../../../components/common/PillGlyph';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';
import type { Medicine } from '../../../types';
import type { HomeCopy } from '../copy';
import { pillboxType } from '../../../theme/pillboxType';
import { SectionHeading } from '../../../components/common/SectionHeading';

interface LowStockGroupProps {
  medicines: Medicine[];
  copy: HomeCopy;
  senior: boolean;
  onPharmaciesPress: () => void;
}

/** Biten ya da azalan ilaçlar ve nöbetçi eczane yolu. */
export function LowStockGroup({ medicines, copy, senior, onPharmaciesPress }: LowStockGroupProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  if (medicines.length === 0) return null;
  const divider = { borderTopWidth: 1, borderTopColor: menu.hairline };

  return (
    <View>
      <SectionHeading title={copy.attention} senior={senior} />
      <View
        style={[styles.group, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
      >
        {medicines.map((medicine, index) => {
          const count = medicine.stockCount ?? 0;
          return (
            <View key={medicine.id} style={[styles.row, index > 0 && divider]} accessible>
              <PillGlyph medicine={medicine} size={36} />
              <View style={styles.texts}>
                <Text style={[pillboxType(17, senior), styles.name, { color: menu.label }]}>
                  {count > 0 ? copy.lowStock(medicine.name) : copy.outOfStock(medicine.name)}
                </Text>
                {count > 0 && (
                  <Text style={[pillboxType(15, senior), { color: menu.secondaryText }]}>
                    {copy.stockLeft(count, medicine.stockUnit)}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
        <TouchableOpacity
          style={[styles.row, divider]}
          onPress={onPharmaciesPress}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={copy.pharmacies}
        >
          <Ionicons
            name="storefront-outline"
            size={MENU.icon.row}
            color={menu.icon}
            style={styles.linkIcon}
          />
          <Text style={[pillboxType(17, senior), styles.name, styles.texts, { color: menu.label }]}>
            {copy.pharmacies}
          </Text>
          <Ionicons name="chevron-forward" size={20} color={menu.icon} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MENU.row.list,
    paddingVertical: 10,
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontWeight: '600',
  },
  linkIcon: {
    width: 36,
    textAlign: 'center',
  },
});
