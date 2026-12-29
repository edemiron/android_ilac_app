import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';

/** Yedi sütun yan yana: 360 dp ekranda "Cum" bundan büyükken komşusuna değer. */
const MAX_SIZE = 16;
const REGULAR_SIZE = 14;
const LINE_RATIO = 1.35;

const sizeOf = (senior: boolean) => (senior ? MAX_SIZE : REGULAR_SIZE);

/** Gün adının satır yüksekliği; hafta kutusunun vakit adları aynı hizadan başlar. */
export const weekdayHeight = (fontScale: number, senior: boolean): number =>
  Math.ceil(Math.min(sizeOf(senior) * fontScale, MAX_SIZE) * LINE_RATIO);

interface WeekdayProps {
  name: string;
  selected?: boolean;
  senior: boolean;
}

export function Weekday({ name, selected = false, senior }: WeekdayProps) {
  const menu = getMenuColors(useTheme().colors);
  const fontSize = sizeOf(senior);
  return (
    <Text
      style={[
        styles.name,
        {
          fontSize,
          lineHeight: Math.floor(fontSize * LINE_RATIO),
          color: selected ? menu.label : menu.secondaryText,
        },
      ]}
      maxFontSizeMultiplier={MAX_SIZE / fontSize}
      numberOfLines={1}
    >
      {name}
    </Text>
  );
}

const styles = StyleSheet.create({
  name: {
    fontWeight: '600',
    textAlign: 'center',
    // Dar sütunda kesilmez, iki yanındaki boşluğa taşar.
    marginHorizontal: -6,
  },
});
