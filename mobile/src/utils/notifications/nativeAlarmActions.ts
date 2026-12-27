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
 *
 * WIDGET: Ana ekran widget'indaki [Alindi] dugmesi (`WidgetTakenReceiver.kt`)
 * AYNI kuyruga yazar (`source: 'widget'`). Widget gun icinde herhangi bir
 * saatte basilabildigi icin ogeye widget onbellegindeki planlanan zaman
 * (`scheduledTime`) da eklenir; "basma anindan cozumle" kurali yalnizca
 * dozun zamaninda basilan bildirim dugmesi icin guvenlidir (bkz.
 * `resolveItemScheduledTime`: bayat widget onbellegi dunku satira basilmasina yol acar).
 *
 * ERKEN ALIM YOK (tolerans SIFIR): widget [Alindi] yalnizca saati gelmis/gecmis
 * dozlar icindir (planlanan zaman <= basis ani). Gelecekteki bir doz
 * icin kaydi native taraf hic yazmaz; yazilmis olsa bile (eski kuyruk, saat
 * degisimi) `resolveItemScheduledTime` ATLAR: erken kaydedilen doz alarm zincirini
 * (notifee tam ekran tetigi) yerinde birakir ve "doz alindi mi" kontroluyle
 * yarisarak cift doza yol acardi.
 *
 * KUYRUK YARISI: temizleme yalnizca ISLENEN ogeleri siler
 * (`clearProcessedAlarmActions`); okuma ile silme arasinda yazilan oge kaybolmaz
 * ve isleme surerken gelen olay icin ikinci bir tur calisir.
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
  /** Kaynak: bildirim dugmesinde yok, widget'ta 'widget'. */
  source?: string;
  /** Yalnizca widget: widget onbelleginin planlanan zamani (yerel, saat dilimsiz). */
  scheduledTime?: string;
}

interface AlarmActionModule {
  getPendingAlarmActions?: () => Promise<string | null>;
  /** ESKI: kuyrugun TAMAMINI siler (okuma ile silme arasinda yazilan ogeyi de). */
  clearPendingAlarmActions?: () => Promise<boolean>;
  /**
   * YENI: yalnizca verilen ogeleri siler. Parametre, `[{timestamp, reminderTimeId}]`
   * JSON metnidir; kuyruga o arada yazilan ogelere dokunulmaz.
   */
  clearProcessedAlarmActions?: (processedJson: string) => Promise<boolean>;
}

function getAlarmModule(): AlarmActionModule | undefined {
  try {
    const { NativeModules } = require('react-native');
    return NativeModules?.AlarmModule as AlarmActionModule | undefined;
  } catch (_error) {
    return undefined;
  }
}

/**
 * Bir sonraki gunun ilk saatlerinde basilan dugme, onceki gecenin dozuna aittir.
 * Native `WidgetTakeRules.LATE_PRESS_WINDOW_MS` ile ayni olmali.
 */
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
  return toLocalScheduledTime(scheduled);
}

const LOCAL_SCHEDULED_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):\d{2}$/;

function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Yerel, saat dilimsiz `YYYY-MM-DDTHH:mm:00` metni. */
function toLocalScheduledTime(date: Date): string {
  return `${localDateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}:00`;
}

/**
 * Kuyruk ogesinin dozunun planlanan zamani.
 *
 * WIDGET ogesi (`source === 'widget'`): widget onbellegini yalnizca JS yeniler;
 * uygulama acilmadan ertesi gun dunku satira basilabilir. Bu yuzden ogenin kendi
 * `scheduledTime`'i yalnizca su kosullarla kabul edilir:
 *  - HH:mm kismi hatirlatmanin SU ANKI saatiyle ayni (saat degistiyse eski slota yazma),
 *  - basma gunu ise (erken alim dahil), YA DA bir onceki gun ve basis anindan en fazla
 *    `LATE_PRESS_WINDOW_MS` once (gece yarisini asan dozun gec basisi).
 * Kosullar tutmazsa "bugun HH:mm" kullanilir. 12 saatlik bildirim kurali widget icin
 * UYGULANMAZ: 10:00'da basilan 23:58 satiri dune degil bugune aittir.
 *
 * Widget icin cozulen zaman basis anindan 1 ms bile ileride ise (tolerans sifir)
 * `null` doner (erken alim: kayit ATLANIR).
 *
 * Bildirim dugmesi (kaynaksiz oge) basma anindan cozumlenir.
 */
function resolveItemScheduledTime(
  item: NativeAlarmAction,
  reminderTime: Pick<ReminderTime, 'time'>
): string | null {
  const pressedAt = new Date(item.timestamp);
  if (item.source !== 'widget') {
    return resolveActionScheduledTime(reminderTime, pressedAt);
  }
  const resolved = resolveWidgetScheduledTime(item, reminderTime, pressedAt);
  return isTooEarly(resolved, pressedAt) ? null : resolved;
}

/** Yerel `YYYY-MM-DDTHH:mm:ss` metni basis anindan ileride mi (saati henuz gelmemis)? */
function isTooEarly(scheduledTime: string, pressedAt: Date): boolean {
  const match = LOCAL_SCHEDULED_TIME_RE.exec(scheduledTime);
  if (!match) return false;
  const [, y, mo, d, hh, mm] = match;
  const scheduledAt = new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm), 0, 0);
  return scheduledAt.getTime() > pressedAt.getTime();
}

function resolveWidgetScheduledTime(
  item: NativeAlarmAction,
  reminderTime: Pick<ReminderTime, 'time'>,
  pressedAt: Date
): string {
  const match =
    typeof item.scheduledTime === 'string'
      ? LOCAL_SCHEDULED_TIME_RE.exec(item.scheduledTime)
      : null;
  if (match) {
    const [, y, mo, d, hh, mm] = match;
    const scheduledAt = new Date(
      Number(y),
      Number(mo) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      0,
      0
    );
    const [slotH, slotM] = reminderTime.time.split(':').map(Number);
    const sameSlot = Number(hh) === slotH && Number(mm) === slotM;
    const isPressDay = `${y}-${mo}-${d}` === localDateKey(pressedAt);
    const pressedAfterMs = pressedAt.getTime() - scheduledAt.getTime();
    const isRecentPreviousDay = pressedAfterMs >= 0 && pressedAfterMs <= LATE_PRESS_WINDOW_MS;
    if (sameSlot && (isPressDay || isRecentPreviousDay)) {
      return item.scheduledTime as string;
    }
  }

  const [hh, mm] = reminderTime.time.split(':').map(Number);
  const today = new Date(pressedAt);
  today.setHours(hh, mm, 0, 0);
  return toLocalScheduledTime(today);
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

/** Sayilan native ertelemeler: kuyruk temizlenemezse ayni basis ikinci kez hak dusmesin. */
const countedSnoozePresses = new Set<string>();
let inFlight: Promise<number> | null = null;
/** Isleme surerken yeni bir olay/cagri geldi: mevcut tur bitince kuyruk BIR KEZ DAHA okunur. */
let rerunRequested = false;
/** Surekli olay yagmuruna karsi emniyet: bir cagri en fazla bu kadar tur doner. */
const MAX_DRAIN_PASSES = 5;

/**
 * Native kuyruktaki aksiyonlari store'a uygular. Uygulanan doz sayisini dondurur.
 * Ayni anda birden fazla cagri tek bir calismaya birlesir; isleme surerken gelen
 * cagri "yeniden calis" bayragi birakir, boylece o arada kuyruga yazilan oge
 * (clear'dan korunmus olsa da) bir sonraki uygulama acilisini beklemez.
 */
export function applyPendingNativeAlarmActions(reason: string): Promise<number> {
  if (inFlight) {
    rerunRequested = true;
    return inFlight;
  }
  inFlight = drain(reason);
  return inFlight;
}

async function drain(reason: string): Promise<number> {
  let total = 0;
  try {
    for (let pass = 0; pass < MAX_DRAIN_PASSES; pass++) {
      rerunRequested = false;
      total += await run(reason);
      if (!rerunRequested) break;
    }
  } finally {
    // Bayrak kontrolu ile ayni senkron adimda birakilir: araya yeni cagri giremez.
    inFlight = null;
  }
  return total;
}

/**
 * Yalnizca ISLENEN ogeleri native kuyruktan siler. Okuma ile silme arasinda
 * yazilan oge kuyrukta kalir. Native ayrica `parseNativeAlarmActions`in eledigi
 * bozuk ogeleri de siler (kendi dogrulamasiyla). Yeni metot yoksa (eski native)
 * eski tam-temizlemeye duser.
 */
async function clearProcessed(
  alarmModule: AlarmActionModule,
  actions: NativeAlarmAction[]
): Promise<void> {
  if (alarmModule.clearProcessedAlarmActions) {
    await alarmModule.clearProcessedAlarmActions(
      JSON.stringify(
        actions.map(a => ({ timestamp: a.timestamp, reminderTimeId: a.reminderTimeId }))
      )
    );
    return;
  }
  await alarmModule.clearPendingAlarmActions?.();
}

async function run(reason: string): Promise<number> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.getPendingAlarmActions) return 0;

  let raw: string | null;
  let actions: NativeAlarmAction[];
  try {
    raw = await alarmModule.getPendingAlarmActions();
    actions = parseNativeAlarmActions(raw);
  } catch (error) {
    log.warn('Native aksiyon kuyrugu okunamadi', { reason, error: String(error) });
    return 0;
  }
  if (actions.length === 0) {
    // Kuyrukta yalnizca BOZUK ogeler olabilir: parse bunlari eler ama kimse silmezse kalici
    // birikirler. Bos "islendi" listesi native'e bozuk ogeleri temizletir. Eski native'de
    // (yalniz tam-temizleme var) dokunulmaz: o, arada yazilan gecerli ogeyi de silerdi.
    if (raw && raw.trim() !== '[]' && alarmModule.clearProcessedAlarmActions) {
      try {
        await clearProcessed(alarmModule, []);
      } catch (error) {
        log.warn('Bozuk native aksiyon ogeleri temizlenemedi', { reason, error: String(error) });
      }
    }
    return 0;
  }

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
  // Ayni doza birden fazla dokunus kuyrukta birikmis olabilir (widget cift dokunus).
  const seen = new Set<string>();
  for (const item of actions) {
    if (item.action !== 'take' && item.action !== 'snooze') continue;
    const state = useMedicineStore.getState();
    const reminderTime = state.reminderTimes.find(rt => rt.id === item.reminderTimeId);
    if (!reminderTime) {
      log.warn('Native aksiyonun hatirlatmasi bulunamadi, atlandi', { reason });
      continue;
    }
    if (item.action === 'snooze') {
      // Ertelemeyi native taraf kurdu; burada yalnizca dozun erteleme hakki dusulur.
      const pressKey = `${item.reminderTimeId}|${item.timestamp}`;
      if (!countedSnoozePresses.has(pressKey)) {
        countedSnoozePresses.add(pressKey);
        state.countDoseSnooze(
          item.reminderTimeId,
          resolveActionScheduledTime(reminderTime, new Date(item.timestamp))
        );
      }
      continue;
    }
    const scheduledTime = resolveItemScheduledTime(item, reminderTime);
    if (!scheduledTime) {
      // Erken alim: doz saati henuz gelmedi. Kayit yazilmaz; kuyruktan yine temizlenir.
      log.warn('Widget aksiyonu doz saatinden erken, atlandi', { reason });
      continue;
    }
    const doseKey = `${item.reminderTimeId}|${scheduledTime}`;
    if (seen.has(doseKey)) continue;
    seen.add(doseKey);
    state.logMedicineTaken(item.reminderTimeId, scheduledTime, item.medicineId);
    applied += 1;
  }

  // Isleme BITTIKTEN sonra temizle (bkz. dosya basi).
  try {
    await clearProcessed(alarmModule, actions);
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
