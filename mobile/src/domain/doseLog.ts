/**
 * Doz kaydı (dose log) domain çekirdeği — TEK KAYNAK.
 *
 * ⚠️ v1.7.4 (Faz 1.1) — İKİ KRİTİK HATANIN ORTAK ÇÖZÜMÜ
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ── HATA 1: Çok dozlu ilaçların sonraki alarmları susturuluyordu ──────────
 * "Bugün bu doz zaten alındı mı?" kontrolü ALTI ayrı yerde şöyle yazılıydı:
 *
 *     ((reminderTimeId && log.reminderTimeId === reminderTimeId) ||
 *      (medicineId     && log.medicineId     === medicineId))      // ← OR!
 *
 * `MedicineLog.medicineId` zorunlu bir alan ve HER logda dolu. `||` yüzünden
 * "ilacın o gün herhangi bir dozu kaydedilmişse" koşul sağlanıyordu.
 * Örnek: İlaç A, rt1=08:00, rt2=20:00. Sabah dozu alınınca akşam alarmı
 *   - arka planda iptal ediliyor (`index.ts` DELIVERED handler),
 *   - `handleIncomingAlarmNavigation` `'dismissed'` dönüyor,
 *   - ekran açılsa bile mount guard kapatıyordu.
 * Yani günde 2+ doz alan HERKES yalnızca ilk dozun alarmını alıyordu —
 * uygulamanın tek işi buydu.
 *
 * Neden testler yakalamadı: `AlarmNavigationStore['medicineLogs']` tipi
 * `medicineId` alanını içermiyordu ve fixture'larda bu alan yoktu; kod ise
 * `(log as any).medicineId` cast'i ile okuyordu. "Farklı reminderTimeId →
 * false" iddiası bu yüzden yanlış pozitif geçiyordu.
 *
 * ── HATA 2: Gün karşılaştırması UTC/yerel karışığıydı ─────────────────────
 * Karşılaştırma `log.scheduledTime.startsWith(<gün>)` ile yapılıyordu; o gün
 * dizesi bazı yerlerde YEREL (`format(now,'yyyy-MM-dd')`), bazı yerlerde UTC
 * (`toISOString().split('T')[0]`) üretiliyordu. Türkiye UTC+3 olduğu için
 * 00:00–03:00 arasındaki dozlar bir ÖNCEKİ güne düşüyordu. Ayrıca
 * `scheduledTime`ın kendisi üç farklı formatta üretiliyor (UTC-Z ISO,
 * saat dilimsiz yerel, epoch-ms string), dolayısıyla dize önekiyle
 * karşılaştırmak zaten güvenilir değildi.
 *
 * Bu modül gün karşılaştırmasını DİZE ÖNEKİ ile değil, zamanı `Date`e
 * çevirip YEREL gün anahtarını hesaplayarak yapar. Böylece üç formatın
 * hepsi doğru güne düşer.
 *
 * v2.5.1 — `startsWith(<gün>)` öneki Ana ekran (`getTodayReminders`), İstatistik,
 * takvim, widget, PDF raporu, kaçırılan doz üretimi ve bakıcı ekranlarında
 * HÂLÂ kullanılıyordu; hepsi `resolveLocalDoseMoment` türevlerine geçirildi.
 * Slot eşleme (`buildMedicineLogSlotKey`) de ham dize yerine `toLocalSlotMinute`
 * kullanır: aynı dozun UTC-Z ve yerel yazımı tek slot sayılır (kayıp doz / çift
 * sayım yok). Var olan log'lar yeniden YAZILMAZ; eşleme okuma tarafında yapılır.
 */

import type { MedicineLog } from '../types';
import { getDateKeyInTimeZone, getZoneOffsetMinutes, normalizeTimeZone } from './timeZone';

/** Kaydedilmiş sayılan durumlar — bekleyen/kaçırılan alarmı susturmaz. */
const RESOLVED_STATUSES: ReadonlyArray<MedicineLog['status']> = ['taken', 'skipped'];

/**
 * Bir `Date`in YEREL gün anahtarı (`yyyy-MM-dd`).
 *
 * `toISOString().split('T')[0]` KULLANILMAZ: o UTC gününü verir ve TR'de
 * 00:00–03:00 arası bir önceki günü gösterir.
 */
export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Bir ilacın `endDate` alanını YEREL gün anahtarına (`yyyy-MM-dd`) çevirir.
 *
 * `endDate` iki biçimde gelebilir:
 *  - yeni kayıtlar: zaten yerel gün anahtarı (`2026-12-27`)
 *  - eski kayıtlar: ISO zaman damgası (`2026-12-26T22:30:00.000Z`)
 *
 * ⚠️ Date-only metni (`'2026-12-27'`) `new Date(...)` ile ayrıştırmak YASAKTIR: ECMAScript onu
 * UTC gece yarısı sayar; UTC'nin gerisindeki saat dilimlerinde yerel gün BİR ÖNCEKİ güne düşer
 * ve kür bir gün erken biter (son günün alarmları kurulmaz). ISO damgası ise `slice(0, 10)` ile
 * UTC gününe kayar. Bu yüzden anahtar desenine uyan metin aynen kullanılır, diğerleri `Date`e
 * çevrilip yerel gün anahtarı alınır. Boş ya da ayrıştırılamayan değer için `null` döner.
 *
 * `frame`: "yerel" günün kime ait olduğu (bakıcı tarafında hastanın saat dilimi); yoksa cihaz.
 */
export function endDateToLocalDateKey(
  value?: string | null,
  frame: DoseFrame = undefined
): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : getDateKeyInFrame(parsed, frame);
}

/**
 * `endDate` değerinin YEREL gün başlangıcı (00:00). Ayrıştırılamazsa `null`.
 * Bkz. `endDateToLocalDateKey` — date-only metni `new Date` ile ayrıştırma.
 */
export function parseEndDateLocalDay(value?: string | null): Date | null {
  const key = endDateToLocalDateKey(value);
  if (!key) return null;
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * `scheduledTime` alanını `Date`e çevirir.
 *
 * Kod tabanında üç format dolaşıyor:
 *   1. `"2026-09-02T05:00:00.000Z"`   → UTC (bildirim yükünden)
 *   2. `"2026-09-02T08:00:00"`        → saat dilimsiz; JS bunu YEREL sayar
 *   3. `"1788365357235"`              → epoch ms **string** (native köprüden)
 *
 * (3) `new Date(...)` ile doğrudan `Invalid Date` üretir; bu yüzden sayısal
 * dizeler önce sayıya çevrilir. Ayrıştırılamayan değer için `null` döner —
 * uydurma bir tarih üretmek yanlış güne kaydetmekten daha kötüdür.
 */
export function parseScheduledTime(scheduledTime?: string | null): Date | null {
  if (!scheduledTime) return null;

  const trimmed = String(scheduledTime).trim();
  if (trimmed.length === 0) return null;

  // Epoch-ms string (yalnızca rakam)
  if (/^\d+$/.test(trimmed)) {
    const asNumber = Number(trimmed);
    if (!Number.isFinite(asNumber)) return null;
    const fromEpoch = new Date(asNumber);
    return Number.isNaN(fromEpoch.getTime()) ? null : fromEpoch;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Saat dilimi bilgisi TAŞIMAYAN yerel "duvar saati" biçimi:
 * `yyyy-MM-dd`, `yyyy-MM-ddTHH:mm`, `yyyy-MM-ddTHH:mm:ss(.sss)` (ayraç `T` ya da boşluk).
 * `Z` ya da `+03:00` gibi bir ofset varsa bu desene UYMAZ; o metin `Date`e çevrilir.
 */
const LOCAL_WALL_CLOCK_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ]([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?)?$/;

/** Yalnız saat (`HH:mm`) — bakıcı kayıtları `scheduledTime`ı bu biçimde yazıyor. */
const TIME_ONLY_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** `completeScheduledTime`: günsüz saat, onay anından en fazla bu kadar ileride bugüne yazılır. */
const MAX_FORWARD_COMPLETION_MS = 12 * 60 * 60 * 1000;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Gün/saat çerçevesi — "yerel" duvar saatinin hangi saat dilimine göre okunacağı:
 *  - `undefined`/`null`/geçersiz metin → bu cihazın saat dilimi (varsayılan, uygulama yolu);
 *  - metin → IANA saat dilimi (ör. `Europe/Istanbul`): bakıcı ekranları hastanın saat dilimini
 *    böyle geçirir, "bugün" hastanın gününe göre çıkar;
 *  - sayı → sabit UTC ofseti dakika olarak (YALNIZ testler; bkz. `resolveLocalDoseMoment`).
 */
export type DoseFrame = number | string | null | undefined;

/**
 * Çerçevenin `instant` anındaki UTC ofseti (dakika). Cihaz çerçevesi (ya da çözülemeyen saat
 * dilimi) için `undefined`: çağıran cihazın yerel `Date` alanlarını kullanır.
 */
function resolveFrameOffsetMinutes(frame: DoseFrame, instant: Date): number | undefined {
  if (typeof frame === 'number') return frame;
  const zone = normalizeTimeZone(frame);
  if (!zone) return undefined;
  return getZoneOffsetMinutes(instant, zone) ?? undefined;
}

/** `date` anının çerçevedeki gün anahtarı (`yyyy-MM-dd`) — "bugün" hesabının TEK yolu. */
export function getDateKeyInFrame(date: Date, frame: DoseFrame = undefined): string {
  if (typeof frame === 'number') {
    const shifted = new Date(date.getTime() + frame * 60_000);
    return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
  }
  const zone = normalizeTimeZone(frame);
  return (zone ? getDateKeyInTimeZone(date, zone) : null) ?? getLocalDateKey(date);
}

/** Bir doz zamanının YEREL günü ve (varsa) YEREL saati. */
interface LocalDoseMoment {
  /** Yerel gün anahtarı (`yyyy-MM-dd`). */
  dateKey: string;
  /** Yerel saat (`HH:mm`); metin yalnız gün içeriyorsa `null`. */
  time: string | null;
}

/**
 * `scheduledTime` metninin YEREL gününü ve saatini çıkarır — gün eşlemenin TEK KAYNAĞI.
 *
 *  - Ofsetsiz yerel biçim (`2026-09-02T08:00:00`, `2026-09-02`) OLDUĞU GİBİ okunur:
 *    zaten yerel duvar saatidir. Date-only metin `new Date` ile ayrıştırılmaz (UTC gece
 *    yarısı sayılıp UTC'nin gerisindeki dilimlerde bir önceki güne düşerdi).
 *  - `Z`li / ofsetli ISO ve epoch-ms metni `Date`e çevrilip CİHAZIN yerel gün/saatine
 *    dönüştürülür. TR'de `2026-09-01T21:30:00.000Z` → `2026-09-02` / `00:30`.
 *  - Boş, yalnız saat (`08:00`) ya da ayrıştırılamayan değer → `null`. Uydurma bir gün
 *    üretmek yanlış güne kaydetmekten iyi değildir.
 *
 * `frame` (bkz. `DoseFrame`): metin verilirse "yerel" gün/saat o IANA saat diliminde (hastanın
 * saat dilimi) hesaplanır; sayı YALNIZ testler içindir ve sabit ofsettir (Europe/Istanbul =
 * 180, UTC = 0). Jest'te `process.env.TZ` çalışma anında `Date`e yansımadığı için sınır
 * senaryoları böyle makineden bağımsız sınanır. Verilmezse cihazın saat dilimi kullanılır.
 * Ofsetsiz yerel metin (`2026-09-02T08:00:00`) çerçeveden bağımsızdır: olduğu gibi okunur.
 */
export function resolveLocalDoseMoment(
  scheduledTime?: string | null,
  frame?: DoseFrame
): LocalDoseMoment | null {
  if (scheduledTime === null || scheduledTime === undefined) return null;
  const trimmed = String(scheduledTime).trim();
  if (trimmed.length === 0) return null;

  const wall = LOCAL_WALL_CLOCK_RE.exec(trimmed);
  if (wall) {
    const [, y, mo, d, hh, mm] = wall;
    // `2026-02-30` gibi takvimde olmayan günü reddet (Date onu Mart'a kaydırır).
    const probe = new Date(Number(y), Number(mo) - 1, Number(d));
    if (probe.getMonth() !== Number(mo) - 1 || probe.getDate() !== Number(d)) return null;
    return { dateKey: `${y}-${mo}-${d}`, time: hh !== undefined ? `${hh}:${mm}` : null };
  }

  const when = parseScheduledTime(trimmed);
  if (!when) return null;
  const utcOffsetMinutes = resolveFrameOffsetMinutes(frame, when);
  if (typeof utcOffsetMinutes === 'number') {
    const shifted = new Date(when.getTime() + utcOffsetMinutes * 60_000);
    return {
      dateKey: `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`,
      time: `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`,
    };
  }
  return {
    dateKey: getLocalDateKey(when),
    time: `${pad2(when.getHours())}:${pad2(when.getMinutes())}`,
  };
}

/** `scheduledTime`ın YEREL gün anahtarı; çıkarılamazsa `null`. Bkz. `resolveLocalDoseMoment`. */
export function getScheduledLocalDateKey(
  scheduledTime?: string | null,
  frame?: DoseFrame
): string | null {
  return resolveLocalDoseMoment(scheduledTime, frame)?.dateKey ?? null;
}

/**
 * Doz slotunun biçimden bağımsız kanonik anahtarı: YEREL `yyyy-MM-ddTHH:mm`.
 *
 * Aynı doz farklı yollarda farklı yazılabiliyor: alarm/ana ekran yerel
 * `2026-09-02T08:00:00`, eski alarm yolu ve bildirim yükü UTC `2026-09-02T05:00:00.000Z`.
 * Ham dize karşılaştırması bunları İKİ ayrı doz sayar (Ana ekranda "bekliyor",
 * istatistikte çift sayım). Saniye ve milisaniye atılır: aynı hatırlatmanın aynı
 * dakikası tek dozdur. Saat çıkarılamazsa `null` (çağıran ham dizeye geri düşer).
 */
export function toLocalSlotMinute(scheduledTime?: string | null): string | null {
  const moment = resolveLocalDoseMoment(scheduledTime);
  return moment?.time ? `${moment.dateKey}T${moment.time}` : null;
}

/** Bir log kaydı, verilen YEREL güne mi ait? */
export function isLogOnLocalDate(
  log: Pick<MedicineLog, 'scheduledTime'>,
  localDate: string
): boolean {
  return getScheduledLocalDateKey(log.scheduledTime) === localDate;
}

/** Bakıcı/uzak kayıtlar için gün çözümlemesine yetecek alanlar. */
type RemoteLogLike = { scheduledTime?: string | null; takenAt?: string | null };

/**
 * Log'un YEREL günü; `scheduledTime` yalnız saat (`08:00`) ise `takenAt`ın gününe düşer.
 *
 * Eski sürümlerin bakıcı "Hasta aldı" kaydı (`logMedicineTakenByCaregiver`) `scheduledTime`a
 * yalnız `HH:mm` yazıyordu; günü taşıyan tek alan `takenAt`. Hastanın kendi istatistiklerinde
 * KULLANILMAZ (orada `isLogOnLocalDate`): bu geri düşüş eski yalnız-saat kayıtlarını
 * birden sayıma sokup aynı dozun iki kez sayılmasına yol açabilirdi.
 */
export function getRemoteLogLocalDateKey(log: RemoteLogLike, frame?: DoseFrame): string | null {
  const scheduled = getScheduledLocalDateKey(log.scheduledTime, frame);
  if (scheduled) return scheduled;
  const scheduledRaw = typeof log.scheduledTime === 'string' ? log.scheduledTime.trim() : '';
  if (scheduledRaw && !TIME_ONLY_RE.test(scheduledRaw)) return null;
  return getScheduledLocalDateKey(log.takenAt, frame);
}

/**
 * Kaydın işaret ettiği dozun YEREL duvar saati (`HH:mm`); yoksa `null`.
 *
 * Yalnız saat (`08:00`) ve ofsetsiz yerel metin (`2026-09-02T08:00:00`) olduğu gibi okunur;
 * `Z`li/ofsetli metin `resolveLocalDoseMoment` ile yerel saate çevrilir.
 * `frame` için bkz. `resolveLocalDoseMoment`.
 */
export function getDoseWallClockTime(
  scheduledTime?: string | null,
  frame?: DoseFrame
): string | null {
  const moment = resolveLocalDoseMoment(scheduledTime, frame);
  if (moment) return moment.time;
  const scheduledRaw = typeof scheduledTime === 'string' ? scheduledTime.trim() : '';
  return TIME_ONLY_RE.test(scheduledRaw) ? scheduledRaw : null;
}

function getRemoteLogLocalTime(log: RemoteLogLike, frame?: DoseFrame): string | null {
  return getDoseWallClockTime(log.scheduledTime, frame);
}

/** Doz durumlarının önceliği: aynı doz için birden çok kayıt varsa yüksek olan geçerlidir. */
const STATUS_PRIORITY: Readonly<Record<MedicineLog['status'], number>> = {
  taken: 3,
  skipped: 2,
  missed: 1,
  pending: 0,
};

function pickHighestPriority<T extends { status?: string | null }>(
  entries: ReadonlyArray<T>
): T | undefined {
  let best: T | undefined;
  let bestPriority = -1;
  for (const entry of entries) {
    const priority = STATUS_PRIORITY[entry.status as MedicineLog['status']] ?? 0;
    if (priority > bestPriority) {
      best = entry;
      bestPriority = priority;
    }
  }
  return best;
}

/**
 * Bakıcı ekranları için: verilen dozun (ilaç + hatırlatma + saat) verilen YEREL
 * gündeki kaydını bulur.
 *
 * Eski eşleme `scheduledTime.includes(rt.time) || takenAt.startsWith(bugün)` idi:
 *  - ilk dal GÜN bakmıyordu → DÜNKÜ kayıt bugünkü dozu "alındı" gösteriyordu
 *    (bakıcı kaçırılan dozdan habersiz kalıyordu);
 *  - ikinci dal yalnız ilaca bakıyordu → sabah dozu akşam dozunu da kapatıyordu.
 * Artık kayıt AYNI ilaç ve AYNI yerel günde olmalı; önce `reminderTimeId`, o yoksa
 * aynı yerel saat eşleşir. `frame`: gün/saat hangi saat diliminde okunacak (bakıcı ekranlarında
 * hastanın saat dilimi; bkz. `DoseFrame`) — `localDate` o çerçevenin günü olmalıdır.
 *
 * Aynı doz için birden çok kayıt olabilir (hastanın kendi kaydı + bakıcının kaydı, ya da
 * `missed` + sonradan `taken`). İlk bulunan değil, önceliği en yüksek olan
 * (taken > skipped > missed) döner. Eski bakıcı kayıtlarında `medicineId` boş; o durumda
 * `dose.medicineName` verildiyse ilaç adıyla (büyük/küçük harf duyarsız) eşlenir.
 */
export function findDoseLogOnLocalDate<
  T extends RemoteLogLike & {
    medicineId?: string | null;
    medicineName?: string | null;
    reminderTimeId?: string | null;
    status?: string | null;
  },
>(
  logs: ReadonlyArray<T> | null | undefined,
  dose: {
    medicineId: string;
    reminderTimeId?: string | null;
    time?: string | null;
    medicineName?: string | null;
  },
  localDate: string,
  frame?: DoseFrame
): T | undefined {
  const doseName = dose.medicineName?.trim().toLocaleLowerCase('tr-TR') || '';
  const isSameMedicine = (entry: T): boolean => {
    if (entry.medicineId === dose.medicineId) return true;
    if (entry.medicineId || !doseName) return false;
    return (entry.medicineName?.trim().toLocaleLowerCase('tr-TR') || '') === doseName;
  };
  const sameDay = (logs || []).filter(
    entry =>
      !!entry && isSameMedicine(entry) && getRemoteLogLocalDateKey(entry, frame) === localDate
  );
  const byTime = dose.time
    ? sameDay.filter(entry => getRemoteLogLocalTime(entry, frame) === dose.time)
    : [];
  if (dose.reminderTimeId) {
    const byId = sameDay.filter(entry => entry.reminderTimeId === dose.reminderTimeId);
    // Kimliği olmayan (eski bakıcı) kayıt aynı saatteyse aynı dozdur; önceliğe katılır.
    if (byId.length > 0) {
      return pickHighestPriority([...byId, ...byTime.filter(entry => !entry.reminderTimeId)]);
    }
  }
  return pickHighestPriority(byTime);
}

/**
 * Log'a yazılacak planlanan zamanı GÜN bilgisiyle tamamlar.
 *
 * Bakıcı/uzak hatırlatma yolları `scheduledTime`ı yalnız `HH:mm` (ya da boş) iletiyor;
 * öyle yazılan log hiçbir güne eşlenemez ve doz Ana ekranda "bekliyor" kalır, istatistikte
 * kaybolur. Gün+saat içeren değer AYNEN döner (biçimi ne olursa olsun — eşleme
 * `resolveLocalDoseMoment` ile yapılır); aksi halde `anchor`ın yerel günü ile
 * `yyyy-MM-ddTHH:mm:00` üretilir. Saat önceliği: metindeki `HH:mm` → `fallbackTime` →
 * `anchor`ın saati.
 *
 * Gün hiç bilinmiyorsa ve saat `anchor`dan 12 saatten fazla İLERİDEYSE doz bir önceki
 * güne aittir (ör. 23:30 dozu 00:05'te onaylandı). Aksi halde BUGÜNÜN henüz gelmemiş
 * dozu "alındı" yazılır; `isDoseLogged` (index.ts arka plan işleyicisi) o gece bugünkü
 * alarmı bastırır ve gerçek doz kaçar.
 *
 * `frame` için bkz. `resolveLocalDoseMoment` (verilmezse cihaz saat dilimi).
 */
export function completeScheduledTime(
  scheduledTime: string | null | undefined,
  fallbackTime?: string | null,
  anchor: Date = new Date(),
  frame?: DoseFrame
): string {
  const moment = resolveLocalDoseMoment(scheduledTime, frame);
  if (moment?.time) return String(scheduledTime).trim();

  const raw = typeof scheduledTime === 'string' ? scheduledTime.trim() : '';
  const time = TIME_ONLY_RE.test(raw)
    ? raw
    : fallbackTime && TIME_ONLY_RE.test(fallbackTime)
      ? fallbackTime
      : anchorWallClockTime(anchor, frame);
  if (moment) return `${moment.dateKey}T${time}:00`;

  return completeTimeNearAnchor(time, anchor, frame);
}

function anchorWallClockTime(anchor: Date, frame?: DoseFrame): string {
  const utcOffsetMinutes = resolveFrameOffsetMinutes(frame, anchor);
  if (typeof utcOffsetMinutes === 'number') {
    const wall = new Date(anchor.getTime() + utcOffsetMinutes * 60_000);
    return `${pad2(wall.getUTCHours())}:${pad2(wall.getUTCMinutes())}`;
  }
  return `${pad2(anchor.getHours())}:${pad2(anchor.getMinutes())}`;
}

/**
 * Yalnız saat (`HH:mm`) bilinen dozu, `anchor` anına göre GÜNÜYLE tamamlar:
 * `anchor`ın yerel günündeki o saat; 12 saatten fazla İLERİDEYSE bir önceki gün.
 */
function completeTimeNearAnchor(time: string, anchor: Date, frame?: DoseFrame): string {
  const [hh, mm] = time.split(':').map(Number);
  const utcOffsetMinutes = resolveFrameOffsetMinutes(frame, anchor);
  if (typeof utcOffsetMinutes === 'number') {
    // Sabit ofsetli çerçeve (testler): duvar saatini UTC alanlarında taşı.
    const offsetMs = utcOffsetMinutes * 60_000;
    const wall = new Date(anchor.getTime() + offsetMs);
    let candidateWall = Date.UTC(
      wall.getUTCFullYear(),
      wall.getUTCMonth(),
      wall.getUTCDate(),
      hh,
      mm,
      0,
      0
    );
    if (candidateWall - offsetMs - anchor.getTime() > MAX_FORWARD_COMPLETION_MS) {
      candidateWall -= 24 * 60 * 60 * 1000;
    }
    const c = new Date(candidateWall);
    return `${c.getUTCFullYear()}-${pad2(c.getUTCMonth() + 1)}-${pad2(c.getUTCDate())}T${time}:00`;
  }

  const candidate = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate(),
    hh,
    mm,
    0,
    0
  );
  if (candidate.getTime() - anchor.getTime() > MAX_FORWARD_COMPLETION_MS) {
    candidate.setDate(candidate.getDate() - 1);
  }
  return `${getLocalDateKey(candidate)}T${time}:00`;
}

/**
 * Bakıcının ya da uzak hatırlatmanın işaret ettiği dozun, BU CİHAZIN (hastanın) saat
 * diliminde günlü planlanan zamanı (`yyyy-MM-ddTHH:mm:00`); çıkarılamazsa `null`.
 *
 * ⚠️ Gün, kayıttaki günlü metinden DEĞİL `anchor` ANINDAN türetilir (`completeScheduledTime`
 * ile aynı 12 saat kuralı). Neden: bakıcı cihazı hastanın saat dilimini bilmez; yazdığı
 * gün KENDİ duvar saatine göredir. `anchor` (bakıcı kaydında `takenAt`, uzak hatırlatmada
 * `createdAt`) saat diliminden bağımsız bir ANDIR; aynı kural hastanın cihazında
 * uygulanınca:
 *  - aynı saat diliminde bakıcının yazdığı günün AYNISI çıkar (yazım da bu kuralla,
 *    aynı andan üretilir — bkz. `caregiverLog.buildCaregiverTakenFields`);
 *  - farklı saat diliminde (ör. bakıcı New York, hasta İstanbul) hastanın günü çıkar.
 *
 * Saat: kayıttaki duvar saati (`HH:mm` ya da günlü metnin saati) → `fallbackTime`
 * (eşleşen hatırlatmanın saati). `anchor` yoksa yalnız günlü kayıt olduğu gibi kullanılır.
 * `frame`: gün hangi saat diliminde türetilecek (varsayılan cihaz = hasta uygulaması; bakıcı
 * ekranları hastanın IANA saat dilimini geçirir; sayı YALNIZ testler içindir).
 */
export function resolvePatientDoseTime(
  scheduledTime: string | null | undefined,
  fallbackTime: string | null | undefined,
  anchor: Date | null,
  frame?: DoseFrame
): string | null {
  const recordTime = getDoseWallClockTime(scheduledTime, frame);
  const time =
    recordTime ?? (fallbackTime && TIME_ONLY_RE.test(fallbackTime) ? fallbackTime : null);
  if (!time) return null;
  if (!anchor || Number.isNaN(anchor.getTime())) {
    const moment = resolveLocalDoseMoment(scheduledTime, frame);
    return moment ? `${moment.dateKey}T${time}:00` : null;
  }
  return completeTimeNearAnchor(time, anchor, frame);
}

interface DoseIdentity {
  /** Dozun kimliği. VARSA eşleşme YALNIZCA buna göre yapılır. */
  reminderTimeId?: string | null;
  /** Yalnızca `reminderTimeId` yoksa devreye giren geri düşüş. */
  medicineId?: string | null;
}

/**
 * Bu doz, verilen yerel günde çözümlenmiş mi (alındı / atlandı)?
 *
 * ⚠️ `reminderTimeId` varsa `medicineId`ye BAKILMAZ. Eski `||` davranışı
 * ilacın herhangi bir dozunu "bu doz" sayıyordu (bkz. dosya başı, Hata 1).
 * `medicineId` yalnızca `reminderTimeId` hiç yoksa kullanılır — o durumda
 * ayırt edecek başka bilgi yoktur.
 */
export function isDoseLogged(
  logs: ReadonlyArray<
    Pick<MedicineLog, 'reminderTimeId' | 'medicineId' | 'scheduledTime' | 'status'>
  >,
  identity: DoseIdentity,
  now: Date = new Date()
): boolean {
  const { reminderTimeId, medicineId } = identity;
  if (!reminderTimeId && !medicineId) return false;

  const localDate = getLocalDateKey(now);

  return (logs || []).some(log => {
    if (!RESOLVED_STATUSES.includes(log.status)) return false;
    if (!isLogOnLocalDate(log, localDate)) return false;

    if (reminderTimeId) {
      return log.reminderTimeId === reminderTimeId;
    }
    return !!medicineId && log.medicineId === medicineId;
  });
}
