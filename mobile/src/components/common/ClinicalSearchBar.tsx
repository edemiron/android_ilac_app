import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors } from '../../theme/menu';
import { pillboxType } from '../../theme/pillboxType';
import { radius } from '../../theme/tokens';

interface ClinicalSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  /** Alanın neyi aradığını anlatan tam ad. */
  accessibilityLabel: string;
  clearLabel: string;
  senior: boolean;
}

export function ClinicalSearchBar({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  clearLabel,
  senior,
}: ClinicalSearchBarProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const clearSize = senior ? SENIOR_TOUCH_TARGET : MIN_TOUCH_TARGET;

  return (
    <View
      style={[styles.container, { backgroundColor: menu.groupSurface, borderColor: menu.outline }]}
    >
      <Ionicons name="search-outline" size={22} color={menu.icon} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        style={[styles.input, { fontSize: pillboxType(17, senior).fontSize, color: colors.text }]}
        accessibilityLabel={accessibilityLabel}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          style={[styles.clear, { width: clearSize, height: clearSize }]}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
        >
          <Ionicons name="close" size={22} color={menu.icon} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 56,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  // Yükseklik yazıyla büyür; büyük yazıda harflerin altı kesilmez.
  input: {
    flex: 1,
    minHeight: 54,
    paddingVertical: 4,
    paddingHorizontal: 0,
    textAlignVertical: 'center',
  },
  clear: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
