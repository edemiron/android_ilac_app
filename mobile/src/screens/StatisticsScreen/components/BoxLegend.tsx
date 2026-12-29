import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import type { CalendarCopy } from '../copy';
import type { CalendarDay } from '../types';
import { markOf, miniMarkOf, MiniSlot, SlotCell, type SlotMarkKind } from './SlotMark';

const ORDER: readonly Exclude<SlotMarkKind, 'empty'>[] = [
  'taken',
  'partial',
  'missed',
  'skipped',
  'unmarked',
  'late',
  'now',
  'snoozed',
  'upcoming',
];
const CELL_SIZE = 22;

interface BoxLegendProps {
  days: CalendarDay[];
  mini?: boolean;
  copy: CalendarCopy;
  senior: boolean;
}

/** Yalnız ekranda görünen işaretlerin adı. Günler zaten sözle okunduğu için TalkBack atlar. */
export function BoxLegend({ days, mini = false, copy, senior }: BoxLegendProps) {
  const menu = getMenuColors(useTheme().colors);
  const shown = new Set(days.flatMap(({ slots }) => slots.map(mini ? miniMarkOf : markOf)));
  return (
    <View style={styles.row} importantForAccessibility="no-hide-descendants">
      {ORDER.filter(kind => shown.has(kind)).map(kind => (
        <View key={kind} style={styles.item}>
          {mini ? (
            <MiniSlot kind={kind} senior={senior} />
          ) : (
            <View style={styles.cell}>
              <SlotCell kind={kind} height={CELL_SIZE} />
            </View>
          )}
          <Text style={[pillboxType(14, senior), styles.name, { color: menu.secondaryText }]}>
            {kind === 'partial' ? copy.partlyTaken : copy.markName(kind)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 6,
    paddingTop: 10,
    paddingHorizontal: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cell: {
    width: CELL_SIZE,
  },
  name: {
    flexShrink: 1,
  },
});
