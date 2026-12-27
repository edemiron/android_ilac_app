/**
 * consentActions — kullanıcının rıza kararını uygulama.
 */
import type { ConsentKind } from '../domain/consent';
import { setConsent } from '../stores/consentStore';
import { useMedicineStore } from '../stores/medicineStore';
import { createScopedLogger } from '../utils/logger';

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
