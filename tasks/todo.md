# 📋 İlaç Hatırlatıcı — Temiz Mimari Yeniden Kodlama Planı (v3.0.0)

**Tarih:** 2026-09-10
**Girdi kararları (kullanıcı):**
1. Kapsam: Katmanlı temiz mimari ile yeniden yazım — aynı özellik seti, saf domain mantığı taşınır, klinik alarm davranışları korunur.
2. Teknoloji: Expo SDK 54 kalır; tek Firebase yığını (`@react-native-firebase`), tek push yolu (FCM), `react-i18next`, tam strict TypeScript — bilinen 7 teknik borç kapanır.
3. Doğrulama: Yeni temiz test paketi; eski testler yalnızca "davranış sözleşmesi" kaynağı olarak kullanılır (invariant çıkarımı zorunlu).
4. Teslimat: Tamamen izole — yeni Firebase projesi, yeni veri. Eski kullanıcı verisi taşınmaz.

**Yeni konum:** `C:\Users\digienes\Documents\ila_v9_clean`
**Hedef sürüm:** 3.0.0 (MAJOR — yeni başlangıç)

---

## Kritik Başarı Koşulları (her fazın "tanımı bitti" kapısı)
- [ ] **K1:** Tüm eski klinik davranış invariant'ları `specs/` içinde yazılı ve her biri en az 1 yeni testle kilitli.
- [ ] **K2:** Hiçbir faz, önceki fazın testleri kırmızıyken kapanmaz.
- [ ] **K3:** Eski koda ait bilinen kusur sınıfları (Y1/Y2, K1-K6, A1, FCM sızıntı) yeni tasarımda **yapısal olarak** imkânsız — her biri için mimari karar kaydı (ADR) + negatif test.
- [ ] **K4:** Samsung Tab S7 FE + Xiaomi cihazlarında kritik senaryo doğrulaması yapılmadan UI fazları kapanmaz.

---

## Faz 0 — Kurulum & Mimari Sözleşme
- [x] 0.1 `ila_v9_clean` klasörü + git repo başlat (2 commit, main dalı)
- [x] 0.2 Expo 54 + RN 0.81.5 + TypeScript scaffold; FULL strict tsconfig (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals` açık) — tsc 0 hata
- [x] 0.3 ESLint (type-aware: `no-floating-promises` error), Prettier, Husky, lint-staged, Jest, CI workflow — lint 0, jest 2/2 yeşil
- [ ] 0.4 Yeni Firebase projesi + emülatör altyapısı (Auth, Firestore, Functions) — `firebase.json`/`.firebaserc` yazıldı; **KULLANICI ADIMI:** `firebase projects:create ilachatirlatici-v9` + `.firebaserc` güncelle
- [x] 0.5 ADR dokümanları: (1) feature-module dizin mimarisi, (2) bağımlılık kuralı (domain ← dışına asla çıkmaz), (3) DI/yapı kurucu deseni, (4) veri sınırı (DTO↔domain Zod), (5) tek FCM bildirim yolu — `docs/adr/ADR-001..005`
- [x] 0.6 `specs/` dizini + parite matrisi şablonu

## Faz 1 — Davranış Envanteri (eski koddan, paralel)
- [x] 1.1 Eski 153 test dosyası taranır → klinik/domain invariant listesi → `specs/invariants/` (4 paralel ajan, 170 invariant)
- [x] 1.2 Ekran/özellik parite matrisi (21 ekran + native modüller + bulut fonksiyonları) → `specs/parity-matrix.md`
- [x] 1.3 Eski kusur sınıflarının tek tek listesi ve "yeni tasarımda nasıl yapısal kapanır" kayıtları → `specs/defect-classes.md` (18 sınıf)
- [x] 1.4 Firestore veri şeması sözleşmesi (yeni proje — en baştan tek token alanı, subscription güvenliği vb.) → `specs/firestore-schema.md`

## Faz 2 — Saf Domain Katmanı (taşınan mantık)
- [x] 2.1 `wheelDateModel` (çark tarih modeli — gün koruma invariant'ı dahil)
- [x] 2.2 `doseLog` / `adherence` / `dateParts` (doz hesabı, uyum matematiği)
- [x] 2.3 `deletions` (tombstone) — yapısal ilk sınıf vatandaş
- [x] 2.4 `pinCrypto` (10k SHA-256, sabit zaman karşılaştırma) + `timeCalculator` → v3'te `doseScheduler` (date-fns kaldırıldı)
- [x] 2.5 Her domain modülü için yeni saf Jest testleri (invariant listesinden kilitli) — 10 suite / 77 test yeşil
- [x] EK: `missedReminders` (grace/logik) ve `syncQueue` (mutex) de domain'e taşındı — planı genişletti

## Faz 3 — Platform & Native Katman
- [x] 3.1 Kotlin portları: `AlarmModule`, `AlarmReceiver` (FSI + BAL opt-in + snooze tuzu), `BootReceiver` (DE + 5 aksiyon), `BootTaskService` (120 sn bütçe + HARD_STOP), `WheelSoundModule`, `DirectBootAlarmHelper`, `AlarmPackage` + `MainActivity`/`MainApplication` — CNG plugin'i (`plugins/withAlarmNative.js`) ile prebuild'de enjekte
- [x] 3.2 Alarm zamanlama motoru (Notifee + exact alarm + full-screen intent; melodi/vibrasyon/kanal/sessiz saat tek kaynak; test alarmı tek kaynak — ALM-18/23/24/45 kapıları)
- [x] 3.3 Tek `@react-native-firebase` kurulumu (web SDK yok) + Auth servisi (Google + e-posta; anonim yok — negatif yüzey testi)
- [x] 3.4 CNG kanıtı: `expo prebuild --clean` + `assembleDebug` → `app-debug.apk` DERLENDİ (Kotlin + manifest merge + tools:replace FCM kanalı); `android/`+`ios/` gitignore (ürün `native/` + plugin'de)
- [x] 3.5 Kapılar: tsc 0 · lint 0 · 21 suite / 168 test yeşil — commit `ecd525a`

## Faz 4 — Veri & Senkron Çekirdeği
- [x] 4.0 Veri katmanı iskeleti: `src/data/storageKeys.ts` (KVKK silme üreteci TEK kaynak) + `storageAdapter` (bozuk JSON izolasyonu, STORE-06) + Zod DTO'lar (`src/data/dto/`, SYNC-16 kapısı) + DTO↔domain mappers
- [x] 4.1 Feature store'lar (`src/stores/`; zustand vanilla `createXStore({ storage, outbox, clock })` — ADR-003): `medicineStore`, `doseLogStore`, `settingsStore`, `caregiverStore`, `medicalIdStore` — god-store yok, çapraz yazım yok (STORE-15..26)
- [x] 4.2 Kalıcı outbox + üstel backoff flusher (STORE-01..14; FIFO, mutex, kısmi teslim, 200 tavan, 30 sn→15 dk)
- [x] 4.3 Senkron çekirdeği (`src/data/sync/`): tombstone güvenli merge (Y1 — silme YALNIZ tombstone parametreli ayrık tiplerle, SYNC-01/02/17), append-only log senkronu (Y2 — 30 gün yalnız YÜKLEME penceresi, PRUNE YOK, SYNC-03/04), LWW + changed-only + 500-batch (SYNC-05/06/15), settings merge:true + deviceOnly deleteField (SYNC-07..11)
- [x] 4.4 Repository arayüzleri + in-memory fake impl (`src/data/repositories/`); Firestore importu yalnız `src/data/**` (ADR-004 lint kapısı)
- [x] 4.5 Yapısal kapanma kanıtları: Y1/K5 yüzey-yok negatif testleri, outbox kalıcılık/boot kurtarma testi, SYNC-16 Zod RED testleri; ADR-006 (veri katmanı: store+outbox+tombstone); kapılar + arşiv

## Faz 5 — Servis Katmanı (36 eski servis → modüler, sorumlulukları net ~15)
- [ ] 5.1 AI servisi (Gemini → Cloud Function; çıktı Zod kapılı — K6 yapısal kapalı, feragat metni zorunlu)
- [ ] 5.2 drugInteraction (RxNav + yerel fallback — `ok` bayrağı ayrımı birinci sınıf)
- [ ] 5.3 TİTCK arama + prospektüs + barkod (VisionCamera)
- [ ] 5.4 Nöbetçi eczane + PDF doktor raporu + yedekleme/geri yükleme
- [ ] 5.5 Bildirim servisi — **tek FCM yolu** (Expo Push yok); Notifee kanal yönetimi tek kaynak
- [ ] 5.6 Bakıcı sistemi: sunucu CSPRNG davet kodu + rate-limit + append-only doz kaydı (K1/K2/K3 yapısal)
- [ ] 5.7 IAP (Premium) + abonelik tier güvenliği (istemciden yazılamaz)

## Faz 6 — Bulut & Kurallar (yeni Firebase projesi) — SIRA DEĞİŞİKLİĞİ (2026-09-11): Kullanıcı onayıyla Faz 5'ten ÖNCE küçük paket olarak işlendi (repo arayüzünün gerçek impl'ini + kural setini tek seferde kanıtlamak). Kapsam daraltıldı:

- [x] 6.0 `firestore.rules` — YENİ PROJE, sıfırdan doğru (v9 şeması birebir, `specs/firestore-schema.md`): deny-by-default (catch-all `write:false`, istemci yazımı yalnız AÇIKÇA listelenen yollarda), anonim kapalı, `actorUid` günden-bir zorunlu (SEC-06/07 — eski istemci yok), davet `get` tamamen kapalı (SEC-17), ilişki id-format + davet-kanıtlı kurulum (SEC-09/11), `subscription` write:false (SEC-12), `config` kapalı (SEC-10), tombstones → `/users/{uid}/deletions/{medicineId}`, catch-all OR tuzağı yok (v1.7.4 dersi yapısal kapalı)
- [x] 6.1 `firebase.json` (firestore target + MEVCUT emulator/functions blokları KORUNDU — yanlışlıkla silme ayrı commit `6b0c87d` ile düzeltildi) + `firestore.indexes.json` (boş — repo sorgularının hiçbiri composite index istemiyor, ADR-007'de belgeli)
- [x] 6.2 `src/data/repositories/firestore/`: `firestorePort` (dar port — serileştirme sınırının önü; RN importu yalnız adapter'da) + `firestoreCloudRepository` (repo mantığı port'a karşı %100 jest-test edilir) + `rnFirestoreAdapter` (üretim, `@react-native-firebase/firestore`)
- [x] 6.3 Hata taksonomisi eşleme (`mapFirestoreError`: unavailable/failed-precondition→CloudOfflineError, deadline-exceeded/cancelled/aborted→CloudTimeoutError, permission-denied→CloudPermissionError, diğerleri→CloudServerError; **RangeError passthrough** — çağıran kontratı bulut hatası DEĞİL, testle kilitli) + sözleşme paritesi (≤500 RangeError, bozuk doküman→dropped, settings boş→null)
- [x] 6.4 `firestoreRules.contract.test.ts` — yapısal kurallar her CI koşusunda kilitli (16 assert); davranışsal emülatör testi bu fazda YOK (Java 1.8 — emülatör Java 11+ ister; komutlar `docs/firebase-kurulum.md` Bölüm 5'te)
- [x] 6.5 `docs/firebase-kurulum.md` — KULLANICI ADIMLARI: `firebase projects:create`, `google-services.json` (app.json `googleServicesFile` zaten bağlı; commit EDİLMEZ), rules deploy, indexes deploy
- [x] 6.6 ADR-007 (port tabanlı repo, barrel izolasyonu, `Query.select` köprü sınırı notu, kural mimarisi) + kapılar (tsc 0 / lint 0 / jest **34 suite 297 test**) + commit `8799b37` + arşiv + lessons

> NOT: `assembleDebug` bu fazda ÇALIŞTIRILMAZ — `google-services.json` kullanıcı adımından önce derleme zorunlu olarak kırılır (beklenen). Derleme kanıtı Faz 3'te alındı; bir sonraki derleme, dosya yerine konduktan sonraki fazda olur.

### Faz 6 ertelenen (Cloud Functions — sonraki pakette)
- [ ] 6.F1 Cloud Functions (Node 22): davet, notify (FCM), geminiGenerate, deleteMyAccount — Secret Manager
- [ ] 6.F2 32+ davranışsal kural testi (emülatör — Java 11+ makine ya da CI servis konteyneri gerekir)
- [ ] 6.F3 Google Sign-In yeni projede uçtan uca (SHA-1 + Play App Signing kaydı)

## Faz 7 — UI Katmanı (ekran ekran, sıra bağımlılığa göre)
- [ ] 7.1 Tasarım sistemi: tema token'ları + tipografi + component kütüphanesi (Themed* ailesi); WCAG/44dp/a11y ESLint kapısı kurulu
- [ ] 7.2 i18n altyapısı (`react-i18next`, TR+EN) — JSX'te ham metin yasak (lint)
- [ ] 7.3 Ekran dalgası 1: Login, Register, Onboarding
- [ ] 7.4 Ekran dalgası 2: Home, AddMedicine, Medicines
- [ ] 7.5 Ekran dalgası 3: AlarmScreen (en kritik — K4 şart), Statistics
- [ ] 7.6 Ekran dalgası 4: Caregiver, CaregiverInvite, Security, Settings
- [ ] 7.7 Ekran dalgası 5: Premium, DutyPharmacy, Interactions, Prospectus, BarcodeScanner, TtsSettings, Permissions, MedicalId
- [ ] 7.8 Her dalga: view saf render + `useXController` + ekran testleri; tablet responsive (useResponsiveLayout deseni) korunur

## Faz 8 — Doğrulama & Yayına Hazırlık
- [ ] 8.1 Yeni test paketi hedefi: eski kapsamın üzerinde (%'de); tüm invariant'lar yeşil
- [ ] 8.2 Sıfır `skip` politikası; TZ çift koşu (UTC + İstanbul)
- [ ] 8.3 Cihaz laboratuvarı: tam ekran alarm, DirectBoot reboot senaryosu, kaçırılan doz, SOS, erken/alarm kalk değişimi, AI fotoğraf akışı
- [ ] 8.4 Maestro E2E uyarlaması (`.maestro` senaryoları)
- [ ] 8.5 KVKK aydınlatma + rıza ekranı + veri taşınabilirliği doğrulaması
- [ ] 8.6 Sürümleme: 3.0.0-rc → 3.0.0; release APK + AAB; CHANGELOG yeni depoda başlar

---

## Açık Riskler
| Risk | Azaltma |
| :--- | :--- |
| Klinik davranış farkı (yeniden yazımdan) | Faz 1 invariant çıkarımı + K4 cihaz doğrulaması + negatif testler |
| İzole proje → eski veri kaybı | Kullanıcı onayı alındı; dokümantasyonda sabit |
| Kapsam büyümesi (i18n, tek yığın aynı anda) | Faz faz teslim; her faz bağımsız doğrulanabilir |
| Süre | Tek oturumda bitmez; fazlar kendi içinde müşteriye sunulabilir paketler |

## Teslimat Protokolü
- Her faz sonrası: test yeşil + rapor bölümü + arşiv kaydı
- Nihai: `ila_v9_clean` içinde kendi `CHANGELOG.md` + `ARCHITECTURE.md`

---

## 📌 İnceleme — Faz 0 + Faz 1 (2026-09-10)

**Yapılan:** `ila_v9_clean` iskeleti kuruldu ve DOĞRULANDI (tsc 0 / eslint 0 / jest 2-2 yeşil, 2 commit). Eski repodan 170 davranış invariant'ı 4 paralel ajanla çıkarıldı; 4 spec dosyası + 18 kusur sınıfı + parite matrisi + Firestore şeması yazıldı. 5 ADR mimari sözleşmeyi kurdu.

**Doğrulama kanıtları:**
- `npm run typecheck` → 0 hata (full strict ilk günden işliyor; kullanılmayan importu gerçekten yakaladı)
- `npm run lint` → 0 hata (type-aware katman; başta 2 yapılandırma hatası düzeltildi)
- `npm test` → 2/2 geçti

**Kullanıcıya kalan dış adımlar (0.4):** yeni Firebase projesi oluştur (`firebase projects:create`), `.firebaserc`'e proje adını yaz, `google-services.json` indirip `mobile/google-services.json` yerine koy (v3'te `google-services.json` kökte — CNG düzeni).

**Sonraki adım (onay gerektirir):** Faz 2 — saf domain katmanı (wheelDateModel, doseLog, adherence, deletions, pinCrypto, dateParts, timeCalculator, syncQueue) + her modülün kendi testlerinin yazılması. Faz 1'de çıkarılan DID-01..55 invariant'ları bu fazın test hedefleridir.

---

## 📌 İnceleme — Faz 2 (2026-09-10)

**Yapılan:** 9 saf domain modülü + barrel `ila_v9_clean/src/domain/` içine yazıldı (wheelDateModel, dateParts, doseLog, adherence, deletions, pinCrypto, doseScheduler [eski timeCalculator], syncQueue, missedReminders). Eski planın 2.4 maddesi genişletildi: missedReminders ve syncQueue de domain'e alındı (mantık taşınabilirdi, test şarttı). 77 yeni davanış testi 9 dosyada invariant ID'leriyle kilitlendi (DID-01..55, STORE-17).

**Doğrulama kanıtları:** `npm run typecheck` 0 · `npm run lint` 0 · `npm test` 10 suite / 77 test yeşil. Commit: `4abe5f6 feat(domain): Faz 2 - saf domain katmani (9 modul) + 77 dakavransal test`.

**Strict TS kapısının yakaladığı gerçek kusurlar (düzeltildi):** regex grup erişiminde olası-undefined (`dateParts.isoToParts`), `withTakenAt` jeneriği testi daraltıyordu (API `as T` + test MedicineLog ile yazıldı), exactOptionalPropertyTypes geçici seçenek kurmayı zorunlu kıldı.

**Test düzeltmeleri (kod değil, beklenti hatası):** Türkçe kesme işareti string delimiter'ı kırdı → çift tırnak; `syncQueue.dispose` sonrası unhandled rejection → rejection kontrolü önce; akşam dozu testi takvim aritmetiğine göre yeniden kuruldu (23:30 dozu "bugünün penceresi" semantiğiyle grace süresince işaretlenmez — eski kodla birebir parite).

**Mimari kazanımlar:** domain tamamen bağımlılıksız — pinCrypto primitifleri enjekte alıyor (ADR-003), doseScheduler date-fns'siz dakika aritmetiği, syncQueue global singleton yok, tüm zaman alımları parametrik (TZ-tutarlı test).

**Sonraki adım (onay gerektirir):** Faz 3 — native Kotlin (alarm/Doze/WakeLock temeli) + React Context provider'lar/kimlik altyapısı + tek `@react-native-firebase` yığını. Faz 2'den Faz 4'e bağlantı: domain tipleri hazır, DTO sınırı ADR-004'e göre kurulacak.

---

## 📌 İnceleme — Faz 3 (2026-09-11)

**Yapılan:** Kotlin native alarm katmanı (9 dosya) `native/android/...` içine yazıldı ve CNG plugin'i (`plugins/withAlarmNative.js`) ile prebuild'de kopyalanıp manifest'e enjekte ediliyor (AlarmReceiver `exported=false`+`directBootAware`, BootReceiver 5 aksiyon, BootTaskService `shortService`+`stopWithTask=false`, FCM varsayılan kanal meta-data'sı `tools:replace` ile). JS tarafında tam alarm motoru (`src/features/notifications/`: trigger/kanal/içerik/sessiz saat/erteleme/iptal/test alarmı — tamamı tek kaynak, emoji yasak) + TEK native köprü (`src/platform/alarm/nativeAlarm.ts`, ALM-12) + Auth servisi (`src/features/auth/`, Google+e-posta, **anonim yok — negatif testle yüzeye kilitli**) + logger/diagnosticTelemetry/defaultSettings yazıldı.

**Doğrulama kanıtları:**
- `npm run typecheck` → 0 · `npm run lint` → 0 · `npm test` → **21 suite / 168 test** yeşil (Faz 2'deki 10 suite / 77 testin üzerine 11 yeni suite)
- **CNG + Gradle kanıtı:** `expo prebuild --clean --platform android` + `gradlew assembleDebug` → **BUILD SUCCESSFUL**, `app-debug.apk` üretildi. Kotlin + ses varlıkları + manifest merge gerçekten derlendi.
- Commit: `ecd525a feat(native): Faz 3 - Kotlin alarm katmani (CNG plugin), Notifee motoru, tek firebase yigini + auth; 168 test`

**Testlerin yakaladığı GERÇEK kusurlar (kod düzeltildi):**
1. **Köprü yöntem adı uyuşmazlığı:** `nativeAlarm` köprüsü `alarmModule.cancelAlarmNotification` yerine sahte adla çağırıyordu → çalışma anında TypeError sessiz yutuluyordu (graceful fallback bunu maskelemişti). Test koymasaydık FSI bildirim iptali CANLI cihazda çalışmayacaktı.
2. **AdMob/tek-yığın ihlali:** eski manifestten sürüklenen `react-native-google-mobile-ads` hem Karar 2'yi (tek `@react-native-firebase` yığını) ihlal ediyordu hem de play-services-ads 25.4.0'ın Kotlin 2.3 metadata'sı derlemeyi kırıyordu → kaldırıldı.
3. **FCM manifest çakışması:** `default_notification_channel_id` hem bizde hem RN firebase messaging'de tanımlıydı → `tools:replace` kuralı plugin'e taşındı.

**Ortam notları:** `google-services.json` doğrulama icin GEÇİCİ kopyalanıp build kanıtı alındıktan sonra silindi (asla commit edilmedi, .gitignore'da zaten). `android/`+`ios/` artık gitignore (`/android/`, `/ios/`) — CNG tekrarlanabilirliği `native/` + plugin'de. `react-native` mock'unun bu Jest ayarında çapraz modülde yakalanmaması nedeniyle native köprüye ADR-003'lü test seam'i eklendi (`__overrideAlarmModuleForTesting` — üretimde inert).

**Sonraki adım (onay gerektirir):** Faz 4 — veri & senkron çekirdeği (feature store'lar, outbox+backoff, tombstone senkron, Zod DTO kapısı, Y1/Y2/K5 negatif testleri).
---

## İnceleme – Faz 4 Veri & Senkron Çekirdeği (2026-09-11)

**Yapılan:** src/data (storageKeys+KVKK üreteci, storageAdapter bozuk-veri izolasyonu), Zod DTO katmanı (medicine/log/settings/caregiver/deletions/medicalId; syNC-16: XSS/null/'25:00'/ekstra alan/geçersiz status → RED, düşen sayılır), mappers (DTO↔domain; tombstones UTC-Z kanonik), KALICI outbox + üstel backoff flusher (STORE-01..14), senkron yöneticisi (Y1 tombstone, Y2 append-only, LWW+changed-only+500-batch), repo arayüzü + in-memory fake (SYNC-13/14 hata enjeksiyonu), 5 feature store (zustand vanilla, god-store yok), doseService + syncService orkestrasyonu, ESLint kısıt kapıları (Firestore yalnız src/data; web firebase SDK yasak), ADR-006.

**Kusur sınıfı kapanış kanıtları:** Y1: arayüzde tombstone'suz silme fonksiyonu YOK (yüzey-yok testi) + bayat cihaz buluttan silmez testi. Y2: log silme/budama fonksiyonu ÜRETİLMEZ — 30 gün yalnız indirme penceresi; eski log bulutta kalır. K5: çevrimdışı yazım kuyrukta kalır (failed → silinmez), flush sonrası buluta ulaşır; tüm 4 dop yazım yolu + silme + bakıcı + ayar outbox'tan geçer.

**Doğrulama:** typecheck 0 · lint 0 · jest 32 suite / 254 test yeşil (86 yeni). Commit: (v9'da yakın zamanda atılacak).

**Testlerin yakaladığı GERÇEK kusurlar:** LWW damga karşılaştırması karma saat-dilimi formatlarında sözcüksel sıralamada YANLIŞ karar veriyordu (+03:00 vs Z) → src/utils/compareIso (Date.parse öncelikli) eklendi, tüm LWW noktaları buna bağlandı; tombstone değerleri DTO sınırında kanonik Z'e indirgendi. Zod v4 çıktısı exactOptionalPropertyTypes ile çakışıyor → şemalar açık çıktı tipiyle cast edildi (z.ZodType<T>).

**Sonraki adım (onay gerektirir):** Faz 5 — UI kabuğu & navigasyon + controller/hook bağlama (feature'ların store'lara bağlanması) veya Faz 6 bulut tarafı (gerçek Firestore impl + kural seti). Önerim: Faz 5'ten önce Faz 6'yı küçük bir paket olarak almak — çünkü firestore kural test seti ile repo arayüzünün gerçek impl'ini tek seferde kanıtlamak mümkün.

---

## İnceleme — Faz 6 (sınırlı paket) Bulut Depo & Kurallar (2026-09-11)

**Yapılan:** irestore.rules yeni proje için sıfırdan (deny-by-default + ISTANBUL dersleri: catch-all OR tuzağı yok — catch-all write:false; sentinel yok — xpiresAtMs baştan bağlayıcı; ctorUid günden-bir; davet istemci get kapalı SEC-17; ilişki/kayıt list query-hizalı), irebase.json + boş irestore.indexes.json, port tabanlı irestoreCloudRepository (RN importu yalnız nFirestoreAdapter'da; repo jest'te %100 sahte port ile), SYNC-13 hata taksonomisi + **RangeError passthrough**, irestoreRules.contract.test.ts (16 yapısal assert, her CI'da), ADR-007, docs/firebase-kurulum.md (kullanıcı adımları).

**Doğrulama:** tsc 0 · lint 0 · jest 34 suite / 297 test yeşil (+43). Commit 8799b37 + 6b0c87d.

**Gerçek engeller aşıldı:** (1) RN firestore v23 köprüsünde Query.select YOK — fetchMedicineLogIds tam doküman indirir; ADR-007'de dürüst kayıt + faz 6F1 budama ile kapanır. (2) firebase.json'da mevcut emulator/functions blokları yanlışlıkla silindi — hemen geri yüklendi (ayrı düzeltme commit'i). (3) Yerel kontrat RangeError'ı yanlışlıkla bulut hatasına çevriliyordu — mapFirestoreError passport listesi testle kilitlendi.

**Kullanıcı adımları (hazır):** irebase projects:create ilachatirlatici-v9 → google-services.json köke → rules+indexes deploy (docs/firebase-kurulum.md).

**Sonraki adım (onay gerektirir):** Faz 5 — Servis Katmanı (36 eski servis → modüler ~15: AI/etkileşim/TİTCK/eczane/bakıcı/IAP) veya Faz 6F1 (Cloud Functions — davet notify geminiGenerate) veya Faz 7 UI başlangıcı. Öneri: Faz 5 servis çekirdeği (UI öncesi tüm iş mantığı hazır olur); 6F1'i cihaz akışına girmeden hemen önceki çeyrekte almak.

## Faz 5 — Servis Katmanı (2026-09-11 oturum planı; PAKET A — servis çekirdeği)

Amaç: 36 eski servisten UI-öncesi taşınabilir çekirdeği modüler ~15'e taşı. Bu oturum = PAKET A (10 modül + testler). Fetch/native teması TÜMÜ port tabanlı (ADR-003; jest'te sahte port), Zod geçitli (ADR-004 dersi: RxNav benzeri API'lerde ok bayrağı birinci sınıf).

### PAKET A (bu oturum)
- [ ] 5.A1 drugInteractionService (5.2): RxNav zaman aşımı portu + yerel TİTCK fallback; ok bayrağı ayrımı — ağ hatası 'etkileşim yok' SAYILMAZ (eski denetim YENİ-3 dersi birebir)
- [ ] 5.A2 	itckService (5.3): arama + prospektüs — fetch portu + Zod DTO + arama/boş sonuç sözleşmesi
- [ ] 5.A3 pharmacyService (5.4): nöbetçi eczane — fetch portu + Zod + cache katmanı sözleşmesi
- [ ] 5.A4 iService (5.1): Cloud Function callable KONTRATI (Faz 6F1'de impl) + Zod çıkış kapısı (K6) + feragat metni yapısal zorunlu + rate limiter portu
- [ ] 5.A5 
otificationService (5.5): TEK FCM yolu — FCM portu + adapter (messaging); token yöneticisi + data-only payload handler sözleşmesi; Expo Push YOK (negatif surface)
- [ ] 5.A6 subscriptionService (5.7): istemci salt-okuma entitlement + YAZMA FONKSİYONU ÜRETİLMEZ (SEC-12 yapısal kapanış)
- [ ] 5.A7 ackupRestoreService (5.4): KVKK anahtar listeli tam yedek + sağlama (checksum) + geri yükleme doğrulaması — storage portu üzerinden
- [ ] 5.A8 caregiverService (5.6 çekirdek): davet kodu üretimi (CSPRNG portu — expo-crypto adapter), ilişki eylemleri caregiverStore üzerinden, kabul akışının sunucu-callable sınırı (6F1'e dek devre dışı — dürüst kayıt)
- [ ] 5.A9 pdfReportService (5.4): doktor raporu — domain veri → HTML (kaçış kapılı!) → yazdırma portu; XSS yapısal kapalı
- [ ] 5.A10 services barrel + docs/adr/ADR-008-faz5-servis-katmani.md + kapılar (tsc/lint/test) + commit + arşiv

### PAKET B (sonraki oturum — cihaz/akış bağımlı)
- [ ] 5.B1 prescription/smartScanner (VisionCamera akışına bağlı — K4 cihaz doğrulamasıyla)
- [ ] 5.B2 widgetService + voice/advanced speech (native bağımlı)
- [ ] 5.B3 caregiverEventHandler/WatchScheduler (FCM streaming — 6F2 sonrası)

### Faz 5 başlığındaki 5.1/5.2/5.3/5.4/5.5/5.6/5.7 eşlemesi yukarıda 5.Ax maddelerinin içinde işlenecek; biten alt maddeler buradan işaretlenecek.
