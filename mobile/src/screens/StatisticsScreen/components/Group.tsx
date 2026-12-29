import { Children, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';

interface GroupProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Satırları ince çizgiyle ayrılan yüzey. İçi boşsa çizilmez. */
export function Group({ children, style }: GroupProps) {
  const menu = getMenuColors(useTheme().colors);
  const rows = Children.toArray(children);
  if (rows.length === 0) return null;
  return (
    <View
      style={[
        styles.group,
        { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
        style,
      ]}
    >
      {rows.map((row, index) => (
        <View key={index} style={index > 0 && { borderTopWidth: 1, borderTopColor: menu.hairline }}>
          {row}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
});
