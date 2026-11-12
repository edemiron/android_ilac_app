/**
 * Notifications — native alarm actions.
 *
 * ⚠️ NEDEN VAR
 * ══════════════════════════════════════════════════════════════════════════
 * v2.5.0'dan beri calan alarmin native bildiriminde [İlacı Aldım] dugmesi var
 * (`AlarmActionReceiver.kt`). Dugme sesi kesip bildirimi kapatiyordu ama dozu
 * KAYDETMIYORDU: JS'e gonderdigi olay "yeni alarm" gibi onbellege aliniyor,
 * doz "alinmadi" kaliyor ve uygulama acildiginda ayni doz icin alarm ekrani
 * yeniden caliyordu (cihazda dogrulandi, 2026-11-12). Hasta "aldim" dedigini
 * saniyor, kayit bos kaliyor; ikinci alarm cift doz riskidir.
 *
 * Cozum: native taraf aksiyonu KALICI bir kuyruga yazar ve (JS ayaktaysa)
 * `OnAlarmAction` olayi gonderir. Bu modul kuyrugu okuyup dozu kaydeder.
 * JS o anda olu ise kayit, uygulamanin bir sonraki acilisinda yazilir.
 *
 * `logMedicineTaken` ayni doz icin ikinci cagrida yan etki uretmez; bu yuzden
 * kuyruk once islenir, SONRA temizlenir (arada cokme olursa aksiyon kaybolmaz).
 */

import { createScopedLogger } from '../logger';
import { ensureUpcomingAlarms } from './continuity';
import type { ReminderTime } from '../../types';

const log = createScopedLogger('NativeAlarmActions');

interface NativeAlarmAction {
  action: string;
  medicineId: string;
  reminderTimeId: string;
  timestamp: number;
}

interface AlarmActionModule {
  getPendingAlarmActions?: () => Promise<string | null>;
  clearPendingAlarmActions?: () => Promise<boolean>;
}

function getAlarmModule(): AlarmActionModule | undefined {
  try {
    const { NativeModules } = require('react-native');
    return NativeModules?.AlarmModule as AlarmActionModule | undefined;
  } catch (_error) {
    return undefined;
  }
}

/** Bir sonraki gunun ilk saatlerinde basilan dugme, onceki gecenin dozuna aittir. */
const LATE_PRESS_WINDOW_MS = 12 * 60 * 60 * 1000;

/**
 * Dugmeye basildigi ana gore dozun PLANLANAN zamani (yerel, saat dilimsiz —
 * store ve alarm ekraninin urettigi bicim).
 */
export function resolveActionScheduledTime(
  reminderTime: Pick<ReminderTime, 'time'>,
  pressedAt: Date
): string {
  const [hh, mm] = reminderTime.time.split(':').map(Number);
  const scheduled = new Date(pressedAt);
  scheduled.setHours(hh, mm, 0, 0);
  // 23:58 dozu icin 00:03'te basildiysa "bugun 23:58" gelecekte kalir; doz dune aittir.
  if (scheduled.getTime() - pressedAt.getTime() > LATE_PRESS_WINDOW_MS) {
    scheduled.setDate(scheduled.getDate() - 1);
  }
  const y = scheduled.getFullYear();
  const m = String(scheduled.getMonth() + 1).padStart(2, '0');
  const d = String(scheduled.getDate()).padStart(2, '0');
  const h = String(scheduled.getHours()).padStart(2, '0');
  const min = String(scheduled.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:${min}:00`;
}

export function parseNativeAlarmActions(raw: string | null | undefined): NativeAlarmAction[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NativeAlarmAction =>
        !!item &&
        typeof item.action === 'string' &&
        typeof item.medicineId === 'string' &&
        typeof item.reminderTimeId === 'string' &&
        typeof item.timestamp === 'number'
    );
  } catch (_error) {
    return [];
  }
}

let inFlight: Promise<number> | null = null;

/**
 * Native kuyruktaki aksiyonlari store'a uygular. Uygulanan doz sayisini dondurur.
 * Ayni anda birden fazla cagri tek bir calismaya birlesir.
 */
export function applyPendingNativeAlarmActions(reason: string): Promise<number> {
  if (!inFlight) {
    inFlight = run(reason).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

async function run(reason: string): Promise<number> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.getPendingAlarmActions) return 0;

  let actions: NativeAlarmAction[];
  try {
    actions = parseNativeAlarmActions(await alarmModule.getPendingAlarmActions());
  } catch (error) {
    log.warn('Native aksiyon kuyrugu okunamadi', { reason, error: String(error) });
    return 0;
  }
  if (actions.length === 0) return 0;

  // LAZY REQUIRE: store bu barrel'i import ediyor (dairesel bagimlilik).
  const { useMedicineStore, whenNotificationWorkSettled } =
    require('../../stores/medicineStore') as typeof import('../../stores/medicineStore');

  const persistApi = (
    useMedicineStore as unknown as {
      persist?: { hasHydrated?: () => boolean; rehydrate?: () => Promise<void> | void };
    }
  ).persist;
  if (persistApi?.hasHydrated && !persistApi.hasHydrated()) {
    await persistApi.rehydrate?.();
  }

  let applied = 0;
  for (const item of actions) {
    if (item.action !== 'take') continue;
    const state = useMedicineStore.getState();
    const reminderTime = state.reminderTimes.find(rt => rt.id === item.reminderTimeId);
    if (!reminderTime) {
      log.warn('Native aksiyonun hatirlatmasi bulunamadi, atlandi', { reason });
      continue;
    }
    const scheduledTime = resolveActionScheduledTime(reminderTime, new Date(item.timestamp));
    state.logMedicineTaken(item.reminderTimeId, scheduledTime, item.medicineId);
    applied += 1;
  }

  // Isleme BITTIKTEN sonra temizle (bkz. dosya basi).
  try {
    await alarmModule.clearPendingAlarmActions?.();
  } catch (error) {
    log.warn('Native aksiyon kuyrugu temizlenemedi', { reason, error: String(error) });
  }

  if (applied > 0) {
    try {
      await whenNotificationWorkSettled();
      await ensureUpcomingAlarms(useMedicineStore.getState(), `native-action:${reason}`);
    } catch (error) {
      log.warn('Native aksiyon sonrasi alarm onarimi basarisiz', { error: String(error) });
    }
  }
  return applied;
}
