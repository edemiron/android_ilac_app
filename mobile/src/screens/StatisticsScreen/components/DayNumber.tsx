import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';

/** Yedi sütunda gün adı ve sayısı en çok bu kata kadar büyür; %200'de komşusuna taşıyordu. */
export const COLUMN_MAX_FONT_SCALE = 1.5;

interface DayNumberProps {
  value: number;
  selected: boolean;
  isToday: boolean;
}

/** Günün sayısı: seçiliyse dolu göz, bugünse halka. */
export function DayNumber({ value, selected, isToday }: DayNumberProps) {
  const menu = getMenuColors(useTheme().colors);
  return (
    <View
      style={[
        styles.eye,
        (selected || isToday) && { borderColor: menu.eyeFill },
        selected && { backgroundColor: menu.eyeFill },
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: selected ? menu.onEye : menu.label },
          (selected || isToday) && styles.strong,
        ]}
        maxFontSizeMultiplier={COLUMN_MAX_FONT_SCALE}
      >
        {value}
      </Text>
    </View>
  );
}

export const DAY_NUMBER_SIZE = 32;

const styles = StyleSheet.create({
  eye: {
    minWidth: DAY_NUMBER_SIZE,
    height: DAY_NUMBER_SIZE,
    borderRadius: MENU.radius.round,
    // Halka yeri her günde ayrılır; seçilince sayı kaymaz.
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  strong: {
    fontWeight: '800',
  },
});
