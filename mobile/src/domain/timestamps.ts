/**
 * Zaman damgasi -> ISO string donusumunun TEK KAYNAGI (saf, Firebase'siz).
 *
 * Neden ayri dosya: hem bulut normalizasyonu (`services/firestoreSync`) hem
 * yedek dogrulayicisi (`utils/syncDataValidator`) hem de persist gocu
 * (`utils/settingsStorage`) AYNI bicimi uretmek zorunda. Biri farkli
 * yuvarlarsa yerel kayit ile bulut dokumani "icerik olarak farkli" gorunur ve
 * `decideCloudWrite` dokumani gereksiz yere ezer (bkz. `cloudWriteDecision.ts`).
 */

/** `Date` gecerliyse ISO string, degilse `undefined` (`toISOString` NaN'de patlar). */
function dateToIso(date: Date): string | undefined {
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/**
 * Firestore `Timestamp` | JSON'a yazilmis Timestamp (`{ seconds, nanoseconds }`)
 * | ISO string | Date -> ISO string. Taninmayan/bos deger icin `undefined`.
 *
 * Duz `{ seconds, nanoseconds }` icin sonuc `Timestamp.toDate()` ile BIREBIR
 * aynidir (`seconds * 1000 + nanoseconds / 1e6`, milisaniyeye kirpilir); yani
 * yedekten geri yuklenen damga, bulutun dondurdugu damgayla ayni dizgiyi verir.
 */
export function toIsoString(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (value instanceof Date) return dateToIso(value);
  if (typeof value !== 'object') return undefined;

  const candidate = value as {
    toDate?: () => Date;
    seconds?: number;
    nanoseconds?: number;
    _seconds?: number;
    _nanoseconds?: number;
  };
  if (typeof candidate.toDate === 'function') {
    try {
      return dateToIso(candidate.toDate());
    } catch {
      return undefined;
    }
  }
  const seconds = typeof candidate.seconds === 'number' ? candidate.seconds : candidate._seconds;
  if (typeof seconds === 'number') {
    const nanoseconds =
      (typeof candidate.seconds === 'number' ? candidate.nanoseconds : candidate._nanoseconds) ?? 0;
    return dateToIso(new Date(seconds * 1000 + nanoseconds / 1e6));
  }
  return undefined;
}
