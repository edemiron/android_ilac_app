import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { pillboxType } from '../../theme/pillboxType';

interface SectionHeadingProps {
  title: string;
  detail?: string;
  senior: boolean;
}

export function SectionHeading({ title, detail, senior }: SectionHeadingProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text
        style={[pillboxType(19, senior), styles.title, { color: colors.text }]}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {detail && (
        <Text style={[pillboxType(15, senior), styles.detail, { color: colors.textSecondary }]}>
          {detail}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 8,
  },
  title: {
    fontWeight: '700',
  },
  detail: {
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
