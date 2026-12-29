import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme, type ThemeColors } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';
import type { DaySlot, DoseState } from '../../HomeScreen/dayBox';
import { getStateLook } from '../../HomeScreen/stateLook';

/** Bir gözün işareti: dozların durumu, bir kısmı alınmışsa `partial`, göz boşsa `empty`. */
export type SlotMarkKind = DoseState | 'partial' | 'empty';

export function markOf({ state, takenCount, doses }: DaySlot): SlotMarkKind {
  if (!state) return 'empty';
  // Kaçan doz varken "1/2" yazmak kaçışı gizlerdi.
  return state !== 'missed' && takenCount > 0 && takenCount < doses.length ? 'partial' : state;
}

/** İşaretler yalnız renkle ayrılmaz: dolgu, çerçeve ve simge de değişir. */
function markBox(kind: SlotMarkKind, colors: ThemeColors): ViewStyle {
  const menu = getMenuColors(colors);
  if (kind === 'empty') return { borderWidth: 1, borderColor: menu.hairline };
  const look = getStateLook(kind === 'partial' ? 'taken' : kind, colors);
  switch (kind) {
    case 'taken':
      return { backgroundColor: look.ink };
    case 'skipped':
    case 'missed':
      return { backgroundColor: look.tagSurface, borderWidth: 2, borderColor: look.ink };
    case 'unmarked':
      return { borderWidth: 1.5, borderStyle: 'dashed', borderColor: look.ink };
    default:
      return { borderWidth: kind === 'upcoming' ? 1.5 : 2, borderColor: look.ink };
  }
}

interface SlotCellProps {
  kind: SlotMarkKind;
  height: number;
  /** `partial` gözde "1/2". */
  text?: string;
}

/** Hafta kutusunun gözü ve işaret açıklamasındaki küçüğü. */
export function SlotCell({ kind, height, text }: SlotCellProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const look = kind === 'empty' || kind === 'partial' ? null : getStateLook(kind, colors);
  const ink = kind === 'taken' ? menu.groupSurface : kind === 'skipped' ? look?.tagInk : look?.ink;
  return (
    <View
      style={[styles.cell, { height, borderRadius: height * 0.26 }, markBox(kind, colors)]}
      testID={`slot-${kind}`}
    >
      {look?.icon ? <Ionicons name={look.icon} size={height * 0.5} color={ink} /> : null}
      {text ? (
        <Text style={[styles.count, { color: menu.label }]} allowFontScaling={false}>
          {text}
        </Text>
      ) : null}
    </View>
  );
}

/** Ayda bekleyen dozun türü ayrılmaz: çalan ve ertelenen, günün kendi listesinde yazar. */
export function miniMarkOf(slot: DaySlot): SlotMarkKind {
  const kind = markOf(slot);
  return kind === 'now' || kind === 'snoozed' ? 'upcoming' : kind;
}

export const MINI_GAP = 3;
export const miniSize = (senior: boolean) => (senior ? 15 : 12);

/** Ay kutusunun gözü: simge sığmaz; dolgu, nokta ve çizgi ayırır. */
export function MiniSlot({ kind, senior }: { kind: SlotMarkKind; senior: boolean }) {
  const { colors } = useTheme();
  const { ink } = getStateLook(kind === 'empty' || kind === 'partial' ? 'taken' : kind, colors);
  const size = miniSize(senior);
  const fill = { backgroundColor: ink };
  // Kesik çerçeve bu boyda parçalanıyor: kaydı olmayan doz çerçevesiz noktadır.
  const isUnmarked = kind === 'unmarked';
  const dot = isUnmarked ? size / 2 : size / 3;
  return (
    <View
      style={[
        styles.mini,
        { width: size, height: size },
        isUnmarked ? null : markBox(kind, colors),
      ]}
      testID={`mini-${kind}`}
    >
      {kind === 'partial' && <View style={[styles.half, fill]} />}
      {kind === 'skipped' && <View style={[{ width: size - 6, height: 2.5 }, fill]} />}
      {kind === 'late' && <View style={[{ width: 2.5, height: size - 6 }, fill]} />}
      {(kind === 'missed' || isUnmarked) && (
        <View style={[{ width: dot, height: dot, borderRadius: dot / 2 }, fill]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  mini: {
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  half: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
  },
});
