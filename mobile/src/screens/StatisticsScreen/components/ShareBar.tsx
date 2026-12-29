import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';

interface ShareBarProps {
  name: string;
  /** Oranın yazılı hâli; çubuk onu yalnız gösterir. */
  detail: string;
  rate: number | null;
  /** En çok kaçan vakit uyarı renginde çizilir; hangisi olduğunu üstteki cümle de söyler. */
  isWeakest?: boolean;
  senior: boolean;
}

export function ShareBar({ name, detail, rate, isWeakest = false, senior }: ShareBarProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  return (
    <View style={styles.row} accessible accessibilityLabel={`${name}, ${detail}`}>
      <View style={styles.texts}>
        <Text style={[pillboxType(16, senior), styles.name, { color: menu.label }]}>{name}</Text>
        <Text style={[pillboxType(15, senior), styles.detail, { color: menu.secondaryText }]}>
          {detail}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: menu.tray }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${rate ?? 0}%`,
              backgroundColor: isWeakest ? colors.warningText : menu.eyeFill,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 6,
    paddingVertical: 12,
  },
  texts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  name: {
    flexShrink: 1,
    fontWeight: '600',
  },
  detail: {
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 10,
    borderRadius: MENU.radius.round,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: MENU.radius.round,
  },
});
