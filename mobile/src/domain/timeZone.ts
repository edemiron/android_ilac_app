/**
 * IANA saat dilimi yardımcıları (`Intl.DateTimeFormat`) — saf, React Native'e bağımsız.
 *
 * Neden var: bakıcı ekranları "bugün"ü bakıcının cihaz saat dilimine göre hesaplıyordu;
 * hasta başka saat dilimindeyse (ör. bakıcı New York, hasta İstanbul) yanlış gün çıkıyordu.
 * Hasta uygulaması kendi IANA saat dilimini `users/{uid}.timeZone` alanına yazar
 * (`services/userTimeZoneSync.ts`); bakıcı tarafı bu modülle hastanın gününü hesaplar.
 *
 * Hermes (Android) ve Node `Intl.DateTimeFormat`'ı `timeZone` seçeneğiyle destekler. Destek
 * yoksa ya da ad geçersizse her fonksiyon `null` döner; çağıranlar cihaz saat dilimine
 * (mevcut davranış) düşer.
 */

/** Firestore'a yazılan/okunan saat dilimi adı için üst sınır (en uzun IANA adları ~30 karakter). */
export const MAX_TIME_ZONE_LENGTH = 64;

/** Bir anın bir saat diliminde duvar saati bileşenleri. */
export interface ZonedParts {
  year: number;
  /** 1-12 */
  month: number;
  day: number;
  /** 0-23 */
  hour: number;
  minute: number;
  second: number;
}

// `Intl.DateTimeFormat` oluşturmak pahalıdır; her saat dilimi için bir kez kurulur.
const formatterCache = new Map<string, Intl.DateTimeFormat | null>();

function getFormatter(timeZone: string): Intl.DateTimeFormat | null {
  if (formatterCache.has(timeZone)) return formatterCache.get(timeZone) ?? null;
  let formatter: Intl.DateTimeFormat | null = null;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    }
  } catch {
    // Geçersiz saat dilimi adı `RangeError` fırlatır.
    formatter = null;
  }
  formatterCache.set(timeZone, formatter);
  return formatter;
}

/** Değer, çalışma ortamının tanıdığı bir IANA saat dilimi adı mı? */
export function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_TIME_ZONE_LENGTH) return false;
  return getFormatter(trimmed) !== null;
}

/**
 * Buluttan/dışarıdan gelen değeri güvenli saat dilimine çevirir: geçerliyse kırpılmış ad,
 * değilse `null` (çağıran cihaz saat dilimine düşer).
 */
export function normalizeTimeZone(value: unknown): string | null {
  return isValidTimeZone(value) ? value.trim() : null;
}

/** Bu cihazın IANA saat dilimi; belirlenemezse `null`. */
export function getDeviceTimeZone(): string | null {
  try {
    if (typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') return null;
    return normalizeTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    return null;
  }
}

/** `date` anının `timeZone` saat diliminde duvar saati bileşenleri; hesaplanamazsa `null`. */
export function getZonedParts(date: Date, timeZone: string): ZonedParts | null {
  if (Number.isNaN(date.getTime())) return null;
  const formatter = getFormatter(timeZone.trim());
  if (!formatter) return null;
  try {
    const values: Record<string, number> = {};
    for (const part of formatter.formatToParts(date)) {
      if (part.type !== 'literal') values[part.type] = Number(part.value);
    }
    const { year, month, day, hour, minute, second } = values;
    if ([year, month, day, hour, minute, second].some(v => !Number.isFinite(v))) return null;
    // Bazı motorlar gece yarısını `24` döndürür.
    return { year, month, day, hour: hour === 24 ? 0 : hour, minute, second };
  } catch {
    return null;
  }
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** `date` anının `timeZone` saat dilimindeki gün anahtarı (`yyyy-MM-dd`); `null` = hesaplanamadı. */
export function getDateKeyInTimeZone(date: Date, timeZone: string): string | null {
  const parts = getZonedParts(date, timeZone);
  return parts ? `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}` : null;
}

/**
 * `date` anında `timeZone`un UTC'ye göre ofseti (dakika; İstanbul = 180, New York kışın = -300).
 * Hesaplanamazsa `null`.
 */
export function getZoneOffsetMinutes(date: Date, timeZone: string): number | null {
  const parts = getZonedParts(date, timeZone);
  if (!parts) return null;
  const wallAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  // Milisaniye kısmı duvar saatinde yok; kıyası saniyeye indirerek yap.
  const instantSeconds = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((wallAsUtc - instantSeconds) / 60_000);
}

/**
 * `timeZone` duvar saatindeki (`dateKey` + `HH:mm`) ANI döndürür; hesaplanamazsa `null`.
 * Yaz/kış saati geçişinde var olmayan saat ileri, tekrar eden saat ilk oluşuma düşer.
 */
export function zonedWallTimeToDate(dateKey: string, time: string, timeZone: string): Date | null {
  const key = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  const clock = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!key || !clock) return null;
  const wallAsUtc = Date.UTC(
    Number(key[1]),
    Number(key[2]) - 1,
    Number(key[3]),
    Number(clock[1]),
    Number(clock[2])
  );
  const firstOffset = getZoneOffsetMinutes(new Date(wallAsUtc), timeZone);
  if (firstOffset === null) return null;
  let instant = wallAsUtc - firstOffset * 60_000;
  // Geçiş sınırında ofset değişebilir: adayın kendi ofsetiyle bir kez düzelt.
  const secondOffset = getZoneOffsetMinutes(new Date(instant), timeZone);
  if (secondOffset !== null && secondOffset !== firstOffset) {
    instant = wallAsUtc - secondOffset * 60_000;
  }
  return new Date(instant);
}
