/**
 * consentActions — kullanıcının rıza kararını ve buluttaki kopyayı silme isteğini uygulama.
 */
import type { ConsentKind } from '../domain/consent';
import { isCloudSyncAllowed, setConsent } from '../stores/consentStore';
import { useMedicineStore } from '../stores/medicineStore';
import { createScopedLogger } from '../utils/logger';
import { getSyncQueue } from '../utils/syncQueue';
import { deleteAllUserData, hasCloudCopy } from './firestoreSync';

const log = createScopedLogger('ConsentActions');

/**
 * Rıza yokken telefonda biriken veriyi eşitler. `syncFromCloud` bulutta kayıt varsa yalnız
 * telefona birleştirir; yükleme ayrıca istenmezse bakıcı yeni ilaçları göremezdi. Sıra
 * önemli: birleştirme başarısızsa eski telefon verisi buluttakinin üzerine yazılmaz.
 */
async function syncAfterConsent(): Promise<void> {
  await useMedicineStore.getState().syncFromCloud();
  await useMedicineStore.getState().syncToCloud();
}

/**
 * Kararı kaydeder. Eşitleme rızası verildiyse bekleyen veri hemen eşitlenir; yoksa
 * kullanıcı "kabul ettim ama hiçbir şey olmadı" durumunda kalırdı.
 * Karar diske yazılamazsa hata fırlatır (rıza verilmemiş sayılır).
 */
export async function decideConsent(
  kind: ConsentKind,
  userId: string,
  granted: boolean
): Promise<void> {
  await setConsent(kind, userId, granted);
  if (kind === 'cloudSync' && granted) {
    void syncAfterConsent().catch((error: unknown) =>
      log.warn('Rıza sonrası ilk eşitleme başarısız', error)
    );
  }
}

/**
 * Buluttaki ilaç, saat, doz ve ayar kopyasını siler. Telefondaki kayıtlar, alarmlar ve hesap
 * kalır. Silinemezse hata fırlatır.
 *
 *  - Eşitleme kuyruğunda çalışır: süren bir yükleme silinenleri geri yazamaz.
 *  - İzin bu arada yeniden verildiyse silmez.
 *  - Önce ve sonra SUNUCUDAN sayar: çevrimdışıyken silme hiç bitmez ya da boş önbelleği görüp
 *    "silinecek kayıt yok" sanardı; kullanıcıya silinmemiş kopya için "silindi" denmemeli.
 */
export async function deleteCloudCopy(userId: string): Promise<void> {
  await getSyncQueue().enqueue(async () => {
    if (await isCloudSyncAllowed(userId)) throw new Error('Bulut eşitlemesi açık, kopya silinmedi');
    await hasCloudCopy(userId);
    await deleteAllUserData(userId);
    if (await hasCloudCopy(userId)) throw new Error('Buluttaki kopya tümüyle silinemedi');
  });
  useMedicineStore.setState({ lastSyncAt: null });
}
