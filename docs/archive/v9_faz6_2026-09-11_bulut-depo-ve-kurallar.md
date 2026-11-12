# Faz 6 Arşivi — Bulut Depo Uygulaması & Firestore Kural Mimarisi (Yeni Proje)

**Tarih:** 2026-09-11
**Depo:** `C:\Users\digienes\Documents\ila_v9_clean`
**Commit:** `8799b37 feat(cloud): Faz 6 - uretim Firestore repo (port tabanli) + yeni proje kurallari (deny-by-default) + contract testi; ADR-007; 297 test` + `6b0c87d fix(cloud): firebase.json emulator/functions bloklarini geri yukle`
**Kapılar:** `tsc` 0 · `eslint` 0 · `jest` 34 suite / 297 test yeşil (+43 yeni)

---

## 1. Teslimat İçeriği

### Kurallar (yeni izole proje)
- `firestore.rules` — `specs/firestore-schema.md`'nin yaptırımı. **Deny by default:** `users/{userId}/{allSubcollections=**}` catch-all `write:false` (v1.7.4 OR tuzağı yapısal imkânsız); açık yazma listesi: medicines, deletions (Y1 tombstone), medicineLogs, settings, caregiverAlerts, caregiverInvites, caregiverRelationships.
  - K1 anonim kapalı; K2 `expiresAtMs` baştan bağlayıcı (sentinel YOK — geçmiş yok);
  - SEC-06/07 `actorUid` GÜNDEN BİR zorunlu (eski istemci yok);
  - SEC-17 davet istemci `get:false` (kabul sunucu callable'ı — Faz 6F1); list query-hizalı;
  - SEC-09 ilişki id-format; SEC-11 bakıcı yalnız kendi alanları (`hasOnly`);
  - SEC-12 subscription `write:false`; SEC-10 config kapalı; globalMedicines okuma oturumlu.
- `firebase.json` — firestore target + mevcut emulator/functions blokları korunuyor. `firestore.indexes.json` — boş (composite index gerekmez, ADR-007).

### Üretim repo imli
- `src/data/repositories/firestore/firestorePort.ts` — dar port (serileşme sınırı `Record<string, unknown>`; `DELETE_FIELD_VALUE` sentineli).
- `firestoreCloudRepository.ts` — `CloudSyncRepository` üretim imli; DTO kapısı + dropped; ≤500 RangeError; log versiyon sorgusu 30-luk docId `in` parçaları; ilişki iki yönlü sorgu + id birleştirme; `mapFirestoreError` taksonomisi (**RangeError passthrough** — testle kilitli).
- `rnFirestoreAdapter.ts` — RN firestore importunun TEK dosyası (ADR-004/005). Bilinen köprü sınırı: `Query.select` YOK → izdüşüm adapter'da (ADR-007'de dürüst kayıt).
- Barrel izolasyonu: `repositories/index.ts` firestore alt dizinini YENİDEN İHRAÇ ETMEZ (Jest'i native'e sokmaz).

### Testler (+43)
- `firestoreCloudRepository.test.ts` (27) — sahte port ile; in-memory impl ile BİREBİR kontrat + hata taksonomisi.
- `firestoreRules.contract.test.ts` (16) — yapısal kurallar her CI koşusunda kilitli.

### Dokümantasyon
- `docs/adr/ADR-007-bulut-depo-ve-kural-mimarisi.md`; `docs/firebase-kurulum.md` (kullanıcı adımları: proje kur, google-services.json, rules/indexes deploy, Java 11'de davranışsal test akışı).

## 2. Gerçek Engeller & Kararlar

1. **RN firestore v23'te `Query.select` yok** → `fetchMedicineLogIds` tam doküman indirir (doğruluk değişmez, taşıma maliyeti ADR'de; Faz 6F1 budama ile sınırlanır).
2. `firebase.json` üzerine yazarken emulator/functions blokları silinmişti → hemen tespit edilip geri yüklendi (ayrı fix commit).
3. Hata sarmalayıcı önce `RangeError`'ı da `CloudServerError`'a çeviriyordu → test yakaladı; passthrough listesi eklendi.

## 3. Sınırlar

- `assembleDebug` bu fazda YOK: `google-services.json` kullanıcı adımından önce derleme zorunlu kırılır (beklenen; Faz 3'te derleme kanıtı alınmıştı).
- Davranışsal emülatör testi YOK (Java 1.8; emülatör 11+ ister) → Faz 6F2.

## 4. Doğrulama Komutları

```
npm run typecheck   # 0 hata
npm run lint        # 0 hata
npm test            # 34 suite / 297 test
```