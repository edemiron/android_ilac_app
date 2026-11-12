# v9 Faz 2 — Saf Domain Katmanı + 77 Davranış Testi (2026-09-10)

**Durum:** Tamamlandı, tüm kapılar yeşil.

## Kapsam
- Yeni repo: `C:\Users\digienes\Documents\ila_v9_clean` (v3.0.0-rc.0)
- 9 saf domain modülü: `wheelDateModel`, `dateParts`, `doseLog`, `adherence`, `deletions`, `pinCrypto`, `doseScheduler` (eski `timeCalculator`), `syncQueue`, `missedReminders`
- 77 davranış testi, 9 dosya — invariant ID'leri ile kilitli (DID-01..55, STORE-17)

## Doğrulama
- `npm run typecheck` → 0 hata
- `npm run lint` → 0 hata
- `npm test` → 10 suite / 77 test geçti
- Commit: `4abe5f6 feat(domain): Faz 2 - saf domain katmani (9 modul) + 77 dakavransal test`

## Öne çıkanlar
- Domain tamamen bağımlılıksız: pinCrypto primitifleri enjekte alır (ADR-003), doseScheduler date-fns'siz, syncQueue global singleton yok.
- Full strict TS gerçek kusurlar yakaladı: regex grup olası-undefined, jenerik daralması, exactOptionalPropertyTypes.
- Eski kod paritesi korundu: akşam dozu (23:30) "bugünün penceresi" semantiği — grace süresince işaretlenmez (bilinçli parite, eski algoritmayla birebir).

## Sonraki
Faz 3 — native Kotlin + React Context sağlayıcıları/kimlik + tek `@react-native-firebase` yığını (kullanıcı onayı bekliyor).