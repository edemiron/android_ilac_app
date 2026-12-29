import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PillGlyph } from '../../../components/common/PillGlyph';
import { useReduceMotion } from '../../../hooks/useReduceMotion';
import { usePillboxColors, type PillboxColors } from '../../../theme/pillbox';
import type { HomeCopy } from '../copy';
import type { DaySlot } from '../dayBox';
import { pillboxType } from '../../../theme/pillboxType';
import type { TimeSlotKey } from '../types';

/** Dört göz yan yana kalır; etiket bu kata kadar büyür, sığmazsa küçülür. */
const LABEL_MAX_FONT_SCALE = 1.5;
const MAX_PILLS = 4;
const LID_OPEN = 0;
const LID_CLOSED = 1;

interface PillBoxProps {
  slots: DaySlot[];
  focusedSlot: TimeSlotKey | null;
  copy: HomeCopy;
  senior: boolean;
  onSlotPress: (key: TimeSlotKey) => void;
}

/** Günün dört gözlü ilaç kutusu. Dozu alınan gözün kapağı kapanır. */
export function PillBox({ slots, focusedSlot, copy, senior, onSlotPress }: PillBoxProps) {
  const box = usePillboxColors();
  return (
    <View style={[styles.box, { backgroundColor: box.tray }]}>
      {slots.map(slot => (
        <Compartment
          key={slot.key}
          slot={slot}
          box={box}
          copy={copy}
          senior={senior}
          selected={slot.key === focusedSlot}
          onPress={() => onSlotPress(slot.key)}
        />
      ))}
    </View>
  );
}

interface CompartmentProps {
  slot: DaySlot;
  box: PillboxColors;
  copy: HomeCopy;
  senior: boolean;
  selected: boolean;
  onPress: () => void;
}

function Compartment({ slot, box, copy, senior, selected, onPress }: CompartmentProps) {
  const { doses, state, takenCount } = slot;
  const closed = state === 'taken' || state === 'skipped';
  const alert =
    state === 'missed'
      ? { fill: box.missed, ink: box.onMissed }
      : state === 'late'
        ? { fill: box.late, ink: box.onLate }
        : null;
  const waiting = doses.filter(dose => dose.state !== 'taken' && dose.state !== 'skipped');
  const pills = (closed ? doses : waiting).slice(0, MAX_PILLS);
  const pillSize = pills.length === 1 ? 44 : pills.length === 2 ? 32 : 26;

  return (
    <TouchableOpacity
      style={styles.compartment}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={copy.slotLabel(slot)}
      accessibilityState={{ selected }}
    >
      {/* Dış halka seçili gözü, iç halka kaçan ya da geciken dozu gösterir. */}
      <View style={[styles.ring, { borderColor: selected ? box.ink : 'transparent' }]}>
        <View
          style={[
            styles.well,
            { backgroundColor: box.well, borderColor: alert ? alert.fill : box.well },
            !state && styles.emptyWell,
          ]}
        >
          <View style={styles.pills}>
            {pills.map(dose => (
              <PillGlyph key={dose.id} medicine={dose.reminder.medicine} size={pillSize} />
            ))}
          </View>
          <Lid closed={closed} skipped={state === 'skipped'} box={box} />
          {alert && (
            <View style={[styles.alert, { backgroundColor: alert.fill }]}>
              <Text style={[styles.alertText, { color: alert.ink }]} allowFontScaling={false}>
                !
              </Text>
            </View>
          )}
          {!closed && takenCount > 0 && (
            <View style={[styles.count, { backgroundColor: box.ink }]}>
              <Text style={[styles.countText, { color: box.base }]} allowFontScaling={false}>
                {takenCount}/{doses.length}
              </Text>
            </View>
          )}
        </View>
      </View>

      <Text
        style={[pillboxType(14, senior), styles.name, { color: box.ink }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={LABEL_MAX_FONT_SCALE}
      >
        {copy.slotName(slot.key)}
      </Text>
      <Text
        style={[pillboxType(14, senior), styles.note, { color: box.mutedInk }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={LABEL_MAX_FONT_SCALE}
      >
        {copy.slotNote(slot)}
      </Text>
    </TouchableOpacity>
  );
}

/** Kapak üst kenarından döner. İlk çizimde oynamaz, yalnız durum değişince kapanır ya da açılır. */
function Lid({ closed, skipped, box }: { closed: boolean; skipped: boolean; box: PillboxColors }) {
  const reduceMotion = useReduceMotion();
  const target = closed ? LID_CLOSED : LID_OPEN;
  const progress = useRef(new Animated.Value(target)).current;
  const shown = useRef(target);

  useEffect(() => {
    if (shown.current === target) return;
    shown.current = target;
    if (reduceMotion) {
      progress.setValue(target);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: target,
      duration: 480,
      easing: Easing.bezier(0.5, 0, 0.3, 1.25),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduceMotion, target]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.lid,
        {
          backgroundColor: box.lid,
          opacity: progress.interpolate({
            inputRange: [0, 0.05, 1],
            outputRange: [0, 1, 1],
            extrapolate: 'clamp',
          }),
          transform: [
            { perspective: 320 },
            {
              rotateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: ['-92deg', '0deg'],
              }),
            },
          ],
        },
      ]}
    >
      <View
        style={[
          styles.seal,
          skipped ? { borderColor: box.ink } : { backgroundColor: box.ink, borderColor: box.ink },
        ]}
      >
        <Ionicons
          name={skipped ? 'play-skip-forward' : 'checkmark'}
          size={skipped ? 18 : 26}
          color={skipped ? box.ink : box.base}
        />
      </View>
    </Animated.View>
  );
}

const WELL_HEIGHT = 76;
const WELL_RADIUS = 14;
const RING = 3;

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: 4,
    padding: 6,
    borderRadius: 22,
  },
  compartment: {
    flex: 1,
    minWidth: 0,
    paddingBottom: 6,
  },
  ring: {
    borderWidth: RING,
    borderRadius: WELL_RADIUS + RING,
  },
  well: {
    height: WELL_HEIGHT,
    borderRadius: WELL_RADIUS,
    borderWidth: RING,
    overflow: 'hidden',
    boxShadow: 'inset 0 4px 9px rgba(0, 0, 0, 0.45)',
  },
  emptyWell: {
    opacity: 0.45,
  },
  pills: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'center',
  },
  lid: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    transformOrigin: 'top',
    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.35)',
  },
  seal: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alert: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
  },
  count: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    paddingHorizontal: 6,
    borderRadius: 999,
  },
  countText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  name: {
    marginTop: 5,
    textAlign: 'center',
    fontWeight: '700',
  },
  note: {
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
