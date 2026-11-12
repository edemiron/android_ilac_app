# Faz 4 Arşivi — Veri & Senkron Çekirdeği (Store + Outbox + Tombstone Senkron + Zod DTO)

**Tarih:** 2026-09-11
**Depo:** `C:\Users\digienes\Documents\ila_v9_clean`
**Kapılar:** `tsc` 0 · `eslint` 0 · `jest` 32 suite / 254 test yeşil (86 yeni)

---

## 1. Teslimat İçeriği

### Veri katmanı `src/data/`
- `storageKeys.ts` — `v9.` önekli TEK anahtar kaynağı + `getAllStorageKeys()` KVKK silme listesi üreteci.
- `storage/{storageAdapter,asyncStorageAdapter}` — KeyValueStorage arayüzü, `readJsonLenient` (bozuk JSON izolasyonu, STORE-06), `writeJson`, `removeKey`.
- `dto/` — Zod v4 strict şemaları: medicine, log, settings, caregiver, medicalId, deletions, common. **SYNC-16 kapısı:** eksik/boş alan, XSS, `'25:00'`, `frequency≤0`, null (bulut), geçersiz status → RED; kötü kayıt düşen (dropped) sayılır, `SyncReport`'ta raporlanır.
- `mappers/` — DTO↔domain; **tombstone değerleri DTO sınırında UTC-Z kanonikleştirilir** (domain sözcüksel karşılaştırmaları güvenli kalsın).
- `outbox/` — kalıcı outbox + üstel backoff flusher (STORE-01..14): diskten kurtarma, idempotent id+kind (missed→taken aynı doküman), 200 tavan → EN ESKİ düşer + log.error, bozuk giriş izolasyonu, FIFO, `SyncQueue` mutex'li flush (STORE-12), kısmi teslim (STORE-13), `computeNextAttemptAt` 30 sn → 15 dk (2× büyüme).
- `repositories/` — `cloudSyncRepository` arayüzü (**Y1 yüzey kapısı:** silme YALNIZ `putMedicineTombstone(id, deletedAt)`; tombstone'suz silme YOK; **Y2 yüzey kapısı:** log silme/prune fonksiyonu ÜRETİLMEZ) + `cloudErrors` (CloudOfflineError/Timeout/Permission, `isCloudOfflineError`) + `inMemoryCloudRepository` (offline/fault enjeksiyonu, 500 → RangeError, DTO parse + dropped sayacı).
- `sync/` — `syncManager`: Y1 tombstone merge (`mergeDeletionRegistries`, SYNC-01/02/17), Y2 append-only (30 gün yalnız İNDİRME penceresi `LOG_DOWNLOAD_WINDOW_DAYS`, yüklemede yaş filtresi YOK, prune YOK), LWW (`utils/compareIso`) + changed-only + 500-batch (SYNC-05/06), settings pendingCloudFields merge:true/deviceOnly deleteField (SYNC-07..12), bozuk kayıt dropped sayacı (SYNC-16).

### Store'lar `src/stores/` (zustand vanilla + ADR-003 fabrikaları — god-store YOK)
- `medicineStore` — add/update/**deleteMedicine (çift tombstone: kayıt silinmeden ÖNCE bulut tombstone + mezar kanalı kuyruğa)**, decrementStock, applyRemoteUpsert, setDeletions, removeLocalMedicine, clearLocal; STORE-20.
- `doseLogStore` — STORE-15/16/18/19: slot koruması, missed→taken tek satır, taken idempotent noop, `applyMissedBatch` + outbox enqueue (K3: source/actorUid enqueue anında dondurulur), adoptRemote.
- `settingsStore` — `pendingCloudFields` alan kilidi; bulut boşsa tam set (SYNC-12); değişen alan merge:true, pending olmayan uzaktan benimsenir; outbox `settings:merge`.
- `caregiverStore` — patientId koruması, K5 outbox (direkt write pending), adoptRemote.
- `medicalIdStore` — STORE-24 varsayılanları, acil kişi UUIDv7, hedefli silme, clear.

### Servisler `src/services/`
- `outboxDelivery` — kind başına repo eşleme + teslimde Zod kapısı (bozuk yük teslim hatası, sessiz düşme YOK).
- `doseService` — STORE-18 (stok yalnız yok→var geçişinde 1 düşer), markMissedNow domain delegasyonu.
- `syncService` — SyncLocalPort adaptörleri + flusher kompozisyonu + `ensureLoaded`.

### Kapılar
- `eslint.config.mjs` ADR-004/005 yaptırımı: `@react-native-firebase/*` yalnız `src/data/**`; web `firebase`/`firebase/*` SDK **tüm katmanlarda yasak**; test dosyalarında izinli.
- `docs/adr/ADR-006-veri-katmani-store-outbox-tombstone.md`.
- Testler: `src/__tests__/helpers/inMemoryStorage.ts`, dtoGate, outbox, flusher, syncManager (21), 5 store, syncService, doseService; Y1/Y2 negatif yüzey testleri `Reflect.has()` ile kilitle.

## 2. Testlerin Yakaladığı GERÇEK Kusurlar

1. **LWW damga karşılaştırma hatası (yayın öncesi yakalandı):** ISO damgaları karışık saat-dilimi formatlarında (`+03:00` vs `Z`) sözcüksel karşılaştırılırsa yanlış taraf kazanır → ilaç/log senkronunda veri kaybı yönünde last-write-wins ihlali. Çözüm: `src/utils/compareIso.ts` (`Date.parse` sayısal öncelikli, çözülemezse sözcüksel fallback) — syncManager (ilaç+log), doseLogStore.adoptRemote, caregiverStore.adoptRemote bu yardımcıyı kullanır.
2. **Zod v4 + exactOptionalPropertyTypes çakışması:** v4'te `.optional()` çıktısı `T | undefined` üretir; snapshot tiplerine atanamaz, ara cast'ler lint'e takılır → çözüm: şema seviyesinde açık çıktı tipi (`as z.ZodType<T>`).

## 3. Ortam / Mimari Kararlar

- Y1/Y2/K5 kusur sınıfları **yapısal** kapanır: kusuru üretecek arayüz yüzeyi yok (negatif test + lint kapısı ile sürekli kilitli).
- Firestore importu yalnız `src/data/**` → Faz 6'da gerçek Firestore impl'i repo arayüzünün arkasına eklenecek; hiçbir store/senkron kodu değişmeyecek.
- Syller: `LOG_DOWNLOAD_WINDOW_DAYS=30`, `RETRY_BASE_MS=30000`, `RETRY_MAX_MS=900000`, batch 500, tavan 200/50000/2000/10000.

## 4. Doğrulama Komutları

```
npm run typecheck   # 0 hata
npm run lint        # 0 hata
npm test            # 32 suite / 254 test
```