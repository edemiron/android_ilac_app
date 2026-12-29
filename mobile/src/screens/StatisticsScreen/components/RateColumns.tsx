import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import type { CalendarCopy } from '../copy';
import type { AdherenceReport, ReportDays } from '../report';
import { COLUMN_MAX_FONT_SCALE } from './DayNumber';

const PLOT_HEIGHT = 110;
/** Bundan çok sütunda her değer ve ad yazılmaz; dar sütunda birbirine girer. */
const MAX_LABELLED = 7;

interface RateColumnsProps {
  columns: AdherenceReport['columns'];
  days: ReportDays;
  copy: CalendarCopy;
  senior: boolean;
}

/** Günlerin ya da haftaların oranı: tek seri, tek renk. Ekran okuyucu hepsini sırayla duyar. */
export function RateColumns({ columns, days, copy, senior }: RateColumnsProps) {
  const menu = getMenuColors(useTheme().colors);
  const last = columns.length - 1;
  const lowest = Math.min(...columns.map(({ rate }) => rate ?? Infinity));
  const lowestAt = columns.findIndex(({ rate }) => rate === lowest);
  const isDense = columns.length > MAX_LABELLED;
  // En düşük sütun sondakinin komşusuysa iki değer üst üste binerdi.
  const labelled = lowestAt === last - 1 ? [lowestAt] : [lowestAt, last];
  const text = [pillboxType(14, senior), styles.text, { color: menu.secondaryText }];
  const names = columns.map(column => copy.columnName(column, days));

  return (
    <View
      style={styles.chart}
      accessible
      accessibilityRole="image"
      accessibilityLabel={copy.columnsLabel(columns, days)}
    >
      <View style={[styles.columns, isDense && styles.dense]}>
        {columns.map(({ start, rate }, index) => (
          <View key={start.getTime()} style={styles.column}>
            {rate !== null && (!isDense || labelled.includes(index)) && (
              <Text
                style={[text, styles.value, { color: menu.label }]}
                maxFontSizeMultiplier={COLUMN_MAX_FONT_SCALE}
                numberOfLines={1}
              >
                {rate}
              </Text>
            )}
            <View
              style={[
                styles.bar,
                rate === null
                  ? { height: 2, backgroundColor: menu.hairline }
                  : {
                      height: Math.max(4, (rate / 100) * PLOT_HEIGHT),
                      backgroundColor: menu.eyeFill,
                    },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={[styles.names, !isDense && styles.namesEven, { borderTopColor: menu.eyeRing }]}>
        {(isDense ? [names[0], names[last]] : names).map((name, index) => (
          <Text
            key={index}
            style={[text, !isDense && styles.name]}
            maxFontSizeMultiplier={COLUMN_MAX_FONT_SCALE}
            numberOfLines={1}
          >
            {name}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    paddingVertical: 14,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    // En yüksek sütunun üstünde değeri için yer.
    minHeight: PLOT_HEIGHT + 24,
  },
  dense: {
    gap: 5,
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    maxWidth: 40,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  names: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 5,
  },
  namesEven: {
    gap: 10,
  },
  name: {
    flex: 1,
  },
  text: {
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  value: {
    // Üç haneli değer dar sütundan taşar, kesilmez.
    width: 44,
    marginHorizontal: -12,
    fontWeight: '700',
  },
});
