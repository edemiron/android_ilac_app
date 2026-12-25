/**
 * Erteleme hakkinin native kopyasi.
 *
 * Native "10 Dk Ertele" dugmesi JS sureci oluyken de basilabilir; sayaci store'dan soramaz.
 * Bu modul store'daki sayaci, siniri ve hatirlatma saatlerini `SnoozeRights.kt`ye yansitir.
 * Kaynak STORE'dur, native yalnizca okur (ve henuz islenmemis kendi basislarini ekler).
 */

import { setNativeSnoozeRights } from './nativeAlarm';

interface SnoozeRightsState {
  reminderTimes: { id: string; time: string }[];
  doseSnoozeCounts: Record<string, number>;
  settings: { maxSnoozeCount: number };
}

interface SnoozeRightsStore<T extends SnoozeRightsState> {
  getState: () => T;
  subscribe: (listener: (state: T, prev: T) => void) => () => void;
  persist?: {
    hasHydrated: () => boolean;
    onFinishHydration: (listener: () => void) => () => void;
  };
}

interface ReminderRights {
  time: string;
  /** Dozun yerel gunu (`yyyy-MM-dd`) → kullanilan hak. */
  used: Record<string, number>;
}

export function buildSnoozeRights(state: SnoozeRightsState): {
  max: number;
  reminders: Record<string, ReminderRights>;
} {
  const reminders: Record<string, ReminderRights> = {};
  for (const { id, time } of state.reminderTimes) reminders[id] = { time, used: {} };
  for (const [key, count] of Object.entries(state.doseSnoozeCounts ?? {})) {
    const separator = key.lastIndexOf('|');
    const reminder = reminders[key.slice(0, separator)];
    if (reminder) reminder.used[key.slice(separator + 1)] = count;
  }
  return { max: state.settings.maxSnoozeCount || 3, reminders };
}

/**
 * Store'u native kopyaya baglar. Diskteki veri yuklenmeden HICBIR SEY yazilmaz: bos
 * baslangic durumu, gecerli kopyayi silip haklari bastan baslatirdi.
 */
export function mirrorSnoozeRights<T extends SnoozeRightsState>(store: SnoozeRightsStore<T>): void {
  const push = () =>
    void setNativeSnoozeRights(JSON.stringify(buildSnoozeRights(store.getState())));

  store.persist?.onFinishHydration(push);
  store.subscribe((state, prev) => {
    if (!store.persist?.hasHydrated()) return;
    if (
      state.doseSnoozeCounts === prev.doseSnoozeCounts &&
      state.reminderTimes === prev.reminderTimes &&
      state.settings.maxSnoozeCount === prev.settings.maxSnoozeCount
    ) {
      return;
    }
    push();
  });
}
