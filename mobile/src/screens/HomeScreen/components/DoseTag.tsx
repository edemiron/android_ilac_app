import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { MENU } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import type { DoseState } from '../dayBox';
import { getStateLook } from '../stateLook';

interface DoseTagProps {
  state: DoseState;
  text: string;
  senior: boolean;
}

/** Dozun durumu: "Alındı 08:04", "Kaçtı". */
export function DoseTag({ state, text, senior }: DoseTagProps) {
  const { tagSurface, tagInk } = getStateLook(state, useTheme().colors);
  return (
    <View style={[styles.tag, { backgroundColor: tagSurface }]}>
      <Text style={[pillboxType(14, senior), styles.text, { color: tagInk }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: MENU.radius.round,
  },
  text: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
