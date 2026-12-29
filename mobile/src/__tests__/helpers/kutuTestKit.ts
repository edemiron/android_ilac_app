/**
 * "Kutu" (Bugün) ekranının bileşen testlerinin ortak malzemesi.
 *
 * - `reactNativeMock`: jest.mock('react-native') için; babel-jest ortamında gerçek RN yüklenmez,
 *   bu yüzden ana bileşenler dize olarak taklit edilir. Animated.Value sayısal aralıkları gerçekten
 *   eşler: kapağın kapalı/açık hâli opaklıktan okunabilsin.
 * - `makeDoses`: gerçek `buildDayDoses` ile doz üretir; durum mantığı taklit edilmez.
 */
import { format } from 'date-fns';
import { buildDayDoses, type DayDose } from '../../screens/HomeScreen/dayBox';
import type { TodayReminder } from '../../screens/HomeScreen/types';
import type { Medicine, MedicineLog, Snooze } from '../../types';
import { createMedicine, createMedicineLog, createReminderTime } from './factories';

interface InterpolationConfig {
  inputRange: number[];
  outputRange: (number | string)[];
}

function interpolate(value: number, { inputRange, outputRange }: InterpolationConfig) {
  const last = inputRange.length - 1;
  if (typeof outputRange[0] === 'string') return outputRange[value >= inputRange[last] ? last : 0];
  const numbers = outputRange as number[];
  if (value <= inputRange[0]) return numbers[0];
  if (value >= inputRange[last]) return numbers[last];
  const i = inputRange.findIndex((point, index) => value >= point && value < inputRange[index + 1]);
  const ratio = (value - inputRange[i]) / (inputRange[i + 1] - inputRange[i]);
  return numbers[i] + ratio * (numbers[i + 1] - numbers[i]);
}

class AnimatedValue {
  constructor(public value: number) {}
  setValue(next: number) {
    this.value = next;
  }
  interpolate(config: InterpolationConfig) {
    return interpolate(this.value, config);
  }
}

export function reactNativeMock() {
  return {
    __esModule: true,
    View: 'View',
    Text: 'Text',
    Image: 'Image',
    TextInput: 'TextInput',
    ScrollView: 'ScrollView',
    TouchableOpacity: 'TouchableOpacity',
    Pressable: 'Pressable',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    ActivityIndicator: 'ActivityIndicator',
    Platform: {
      OS: 'android',
      select: (map: Record<string, unknown>) => map.android ?? map.default,
    },
    StyleSheet: {
      create: <T>(styles: T): T => styles,
      flatten: <T>(style: T): T => style,
      hairlineWidth: 1,
    },
    Animated: {
      Value: AnimatedValue,
      View: 'View',
      timing: () => ({ start: () => undefined, stop: () => undefined }),
    },
    Easing: { bezier: () => () => 0 },
    AccessibilityInfo: {
      isReduceMotionEnabled: () => Promise.resolve(false),
      addEventListener: () => ({ remove: () => undefined }),
    },
  };
}

/** Bir stilin (diziler, iç içe) tek nesneye düzleşmiş hâli. */
export const flatStyle = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

export interface DoseSpec {
  /** `HH:mm`. */
  time: string;
  name?: string;
  /** Kayıt yoksa doz bekliyordur. */
  status?: MedicineLog['status'];
  takenAt?: string;
  medicine?: Partial<Medicine>;
}

const dateKey = (date: Date) => format(date, 'yyyy-MM-dd');

export function makeReminders(specs: DoseSpec[], date: Date): TodayReminder[] {
  return specs.map((spec, index) => {
    const medicine = createMedicine({
      id: `m${index}`,
      name: spec.name ?? `İlaç ${index + 1}`,
      ...spec.medicine,
    });
    const reminderTime = createReminderTime({
      id: `r${index}`,
      medicineId: medicine.id,
      time: spec.time,
    });
    const log = spec.status
      ? createMedicineLog({
          id: `l${index}`,
          medicineId: medicine.id,
          reminderTimeId: reminderTime.id,
          scheduledTime: `${dateKey(date)}T${spec.time}:00`,
          status: spec.status,
          takenAt: spec.takenAt,
        })
      : undefined;
    return { medicine, reminderTime, log };
  });
}

/** `date` gününün dozları, `now` anındaki durumlarıyla. */
export function makeDoses(
  specs: DoseSpec[],
  now: Date,
  options: { date?: Date; snoozes?: Snooze[] } = {}
): DayDose[] {
  const date = options.date ?? now;
  return buildDayDoses(makeReminders(specs, date), options.snoozes ?? [], date, now);
}
