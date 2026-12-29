import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { getMenuColors } from '../../theme/menu';
import type { Medicine } from '../../types';
import { PillGlyph } from './PillGlyph';

interface MedicineThumbProps {
  medicine: Medicine;
  size: number;
  style?: StyleProp<ViewStyle>;
}

/** İlacın listedeki görüntüsü: fotoğrafı varsa o, yoksa kendi hapı. */
export function MedicineThumb({ medicine, size, style }: MedicineThumbProps) {
  const menu = getMenuColors(useTheme().colors);
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.28) };
  return (
    <View style={[styles.box, box, { backgroundColor: menu.tray }, style]}>
      {medicine.imageUri ? (
        <Image source={{ uri: medicine.imageUri }} style={box} />
      ) : (
        <PillGlyph medicine={medicine} size={Math.round(size * 0.78)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
