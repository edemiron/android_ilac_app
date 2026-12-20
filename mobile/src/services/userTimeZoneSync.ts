/**
 * Kullanıcının IANA saat dilimini `users/{uid}.timeZone` alanına yazar.
 *
 * Neden: bakıcı ekranları "bugün"ü hastanın saat dilimine göre hesaplar (bkz.
 * `caregiverService.getPatientTimeZone` ve `domain/timeZone.ts`). Hasta başka saat
 * dilimindeyken bakıcının cihaz günü yanlış güne düşüyordu.
 *
 * Kurallar:
 *  - YALNIZ DEĞİŞİNCE yazılır: son yazılan değer AsyncStorage'ta (kullanıcı başına) tutulur;
 *    cihazın saat dilimi aynıysa ağa hiç gidilmez.
 *  - Ağ/izin hatası SESSİZ: başarısızlıkta önbellek güncellenmez, bir sonraki ön plana
 *    gelişte yeniden denenir. Hiçbir akış bu yüzden kırılmaz.
 *  - Firestore kuralı DEĞİŞMEDİ: `users/{uid}` yazımı zaten yalnız sahibine açık
 *    (`allow write: if isOwner(userId)`); bakıcı aynı belgeyi aktif ilişkiyle okur.
 *  - Aynı değer için eşzamanlı ikinci çağrı yeni yazım başlatmaz (ön plana dönüş + açılış
 *    birlikte tetiklenir).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { getDeviceTimeZone } from '../domain/timeZone';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('UserTimeZoneSync');

const GUEST_UID = 'guest_local_user';
const SYNCED_KEY_PREFIX = '@user_timezone_synced_';

/** Kullanıcı başına yazımı süren saat dilimi (yinelenen yazımı önler). */
const inFlight = new Map<string, string>();

/**
 * Cihazın saat dilimi `users/{uid}.timeZone`dan farklıysa yazar.
 * Yazım yapıldıysa `true`; değişiklik yok / saat dilimi bilinmiyor / hata → `false`.
 */
export async function syncUserTimeZone(uid: string | null | undefined): Promise<boolean> {
  if (!uid || uid === GUEST_UID) return false;

  const timeZone = getDeviceTimeZone();
  if (!timeZone) return false;
  if (inFlight.get(uid) === timeZone) return false;

  const storageKey = `${SYNCED_KEY_PREFIX}${uid}`;
  inFlight.set(uid, timeZone);
  try {
    const lastSynced = await AsyncStorage.getItem(storageKey);
    if (lastSynced === timeZone) return false;

    await setDoc(doc(db, 'users', uid), { timeZone }, { merge: true });
    await AsyncStorage.setItem(storageKey, timeZone);
    log.debug('Saat dilimi users belgesine yazıldı', { timeZone });
    return true;
  } catch (error) {
    // Çevrimdışı / izin hatası: sessiz; önbellek güncellenmediği için yeniden denenir.
    log.debug('Saat dilimi yazılamadı (yeniden denenecek)', error);
    return false;
  } finally {
    if (inFlight.get(uid) === timeZone) inFlight.delete(uid);
  }
}
