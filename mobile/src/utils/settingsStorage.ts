/**
 * `medicineStore` persist şeması sürümü ve göç (migration).
 *
 * ⚠️ v1.8.0 — TEK STORE'A GEÇİŞ, ŞEMA SÜRÜMÜ 2
 * ══════════════════════════════════════════════════════════════════════════
 *
 * v1'de aynı veri BEŞ ayrı `persist` altında tutuluyordu:
 *
 *     medicine-store                  ← asıl store
 *     ilac-app-medicines-storage      ← AYNA (ilaçlar + hatırlatma saatleri)
 *     ilac-app-logs-storage           ← AYNA (doz kayıtları)
 *     ilac-app-snoozes-storage        ← kullanılmıyordu
 *     ilac-app-settings-storage       ← kullanılmıyordu
 *
 * Slice store'ları ÜRETİMDE hiçbir yer OKUMUYORDU; `medicineStore` onlara
 * yalnızca yazıyordu (`_useMedicinesStore.setState`, `replaceMedicineLogs`).
 * Sonuç: her ilaç eklemesi/silmesi ve her doz kaydı diskte İKİ KEZ
 * yazılıyordu, açılışta beş store hidrate oluyordu ve ilaç listesi diskte iki
 * kopya halinde duruyordu — birbirinden sapabilecek iki kopya.
 *
 * v1.8.0'da slice store'lar tamamen silindi. Bu, persist şemasını
 * DEĞİŞTİRDİĞİ için sürüm 2'ye çıkıldı.
 *
 * ── GÖÇ NEDEN ESKİ VERİYİ TAŞIMIYOR ──────────────────────────────────────
 * Uygulama YAYINDA DEĞİL: korunması gereken tek bir gerçek kullanıcı verisi
 * yok. Bu durumda v1 şemasını v2'ye dönüştürmeye çalışmak, hiç kimsenin
 * ihtiyaç duymadığı bir kod yolunu sonsuza kadar taşımak demek — ve o yol
 * asla gerçek veriyle test edilmeyeceği için ilk kullanımında bozuk çıkma
 * olasılığı yüksek.
 *
 * Bu yüzden göç bilinçli olarak ESKİ STATE'İ ATAR ve temiz başlangıç durumu
 * döndürür. Yayına çıktıktan sonra bu davranış DEĞİŞMELİ: v2'den sonraki her
 * sürüm gerçek bir dönüşüm yazmak zorundadır.
 */

// Zaman damgası -> ISO dönüşümünün tek kaynağı (bulut normalizasyonuyla paylaşılır).
import { toIsoString } from '../domain/timestamps';

/**
 * Persist şeması sürümü.
 *
 * ⚠️ Bunu artırdığında `migrateMedicineStoreState` içine GERÇEK bir dönüşüm
 * yazman gerekir — `version < 2` için "state'i at" davranışı yalnızca yayın
 * öncesi v1 verisi içindir; v2'den sonraki her sürüm dönüşüm taşımalıdır.
 *
 *  - 2 → 3 (v2.5.1): bakıcı doz kayıtlarındaki ham `createdAtServer`
 *    (`{ seconds, nanoseconds }`) ISO string'e çevrilir; bkz. aşağıdaki gerekçe.
 */
export const SETTINGS_STORAGE_VERSION = 3;

/**
 * Bakıcı kaydının `createdAtServer`ı yerel state'te ISO string olmalı
 * (`normalizeCloudMedicineLog` / `MedicineLogSchema` ile aynı biçim).
 *
 * Normalizasyondan ÖNCE persist edilmiş kayıtlarda bu alan düz
 * `{ seconds, nanoseconds }` nesnesidir. Birleştirmede yerel kayıt kazandığı
 * için bu biçim kendiliğinden düzelmez: `decideCloudWrite` her senkronda
 * "içerik farklı" der ve bakıcı dokümanını `batch.set` ile ezip sunucu zaman
 * damgasını siler. Bu yüzden diskteki kayıtlar BİR KEZ, göç sırasında
 * düzeltilir. Çevrilemeyen değer atılır; başka hiçbir alana dokunulmaz.
 */
function normalizePersistedServerTimestamps(persistedState: unknown): unknown {
  if (!persistedState || typeof persistedState !== 'object') return persistedState;
  const state = persistedState as { medicineLogs?: unknown };
  if (!Array.isArray(state.medicineLogs)) return persistedState;

  const medicineLogs = state.medicineLogs.map(entry => {
    if (!entry || typeof entry !== 'object') return entry;
    const { createdAtServer, ...rest } = entry as Record<string, unknown>;
    if (createdAtServer === undefined || typeof createdAtServer === 'string') return entry;
    const iso = toIsoString(createdAtServer);
    return iso === undefined ? rest : { ...rest, createdAtServer: iso };
  });
  return { ...state, medicineLogs };
}

/**
 * Persist göçü.
 *
 *  - v1 (beş ayrı persist) → ATILIR; `undefined` döndürmek zustand'a "kalıcı
 *    veri yok, temiz başlangıç durumunu kullan" demektir (gerekçe dosya başında).
 *  - v2 → v3: bakıcı kayıtlarının `createdAtServer`ı ISO'ya çevrilir.
 */
export function migrateMedicineStoreState(persistedState: unknown, version: number): unknown {
  if (version < 2) {
    // Bilinçli olarak taşınmıyor — bkz. dosya başı.
    return undefined;
  }
  if (version < 3) {
    return normalizePersistedServerTimestamps(persistedState);
  }
  return persistedState;
}
