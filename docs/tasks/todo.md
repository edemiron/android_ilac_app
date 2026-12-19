# Proje TODO ve Sprint Durumu

**Son güncelleme:** 2026-12-18

## 🔄 2026-12-18 Otonom Checkpoint

- ✅ Server CI sözleşmesi düzeltildi: `npm ci`, ESLint, Prettier, typecheck ve Jest smoke test geçiyor.
- ✅ Mobile CI regression scriptleri eklendi: settings 22/22, caregiver 88/88, critical 96 geçti (Firestore emulator suite koşullu skip).
- ✅ Expo config tek canonical `expo` kaynağına indirildi; AdMob plugin `androidAppId` sözleşmesine taşındı.
- ✅ Android debug ve release buildleri JDK 17 / Gradle 8.14.3 ile başarılı. Release APK v2 imzalı ve apksigner ile doğrulandı (`2.5.1`, versionCode 95). APK SHA-256: `216F6CB186CB38A4F50725F100E612C2DDFB4DE8857C39B74420BF90591C27C8`; AAB SHA-256: `15216AB9D5D171A040A7F3F56D04B31CBDB4A7141652B957FACA3B4CAD756060`.
- ✅ Maestro E2E workflow native Android kaynağını koruyacak ve doğru root flow yollarını kullanacak şekilde düzeltildi; emülatör CI çalışması bekleniyor. Login/AccountDeletion regression 23/23 geçti.
- ⚠️ Bu makinede `adb devices` bağlı cihaz döndürmedi; cihaz smoke testi ve Play Console yüklemesi bekliyor.
- ⚠️ iOS AdMob `iosAppId`, KVKK hukuk alanları ve account deletion canlı deploy doğrulaması açık.

---

## ✅ Tamamlanmış Sprintler

### Sprint 0 (Haziran başı): Kritik Güvenlik + Coverage Gate
- **PR:** [#1](https://github.com/edemiron/android_ilac_app/pull/1) (açık)
- 16 dosya, +2624/-507 satır
- 6 kritik güvenlik düzeltmesi (PIN hash, notification visibility, BootReceiver, PDF XSS, Firestore rules, API key sanitization)
- 9 yeni test (authValidation, LoginScreen)
- CI coverage gate + babel transform-remove-console
- Bkz: PR commit message

### Sprint 1 (Kısmi): Hızlı Kazanımlar
- Keyguard bypass kaldırma (MainActivity.kt)
- Lint hata düzeltmeleri (11 → 0 error)
- Kayıp utils dosyaları yeniden oluşturuldu:
  - `src/utils/authValidation.ts`
  - `src/utils/defaultSettings.ts`
  - `src/utils/diagnosticTelemetry.ts`
  - `src/utils/alarmNavigation.ts`
  - `src/utils/miuiHelper.ts` (safe null check)

### Sprint 2: App.tsx Hook Refactor (4/4 hook çıkartıldı)
- `usePermissionsGate` (50 satır)
- `useSecurityGate` (127 satır)
- `useBootRecovery` (91 satır)
- `useAlarmQueue` (52 satır)
- **App.tsx: 1287 → 1210 satır (-77 satır, -6%)**

### Sprint 1.7: Kapanış + Test Regression (kısmen)
- ✅ xlsx dependency kaldırıldı
- ✅ `localMedicineImage.ts` kayıp dosya yeniden oluşturuldu
- ✅ `settingsStorage.ts` kayıp dosya yeniden oluşturuldu
- ✅ drugInteraction test skip edildi (Sprint 4'te düzeltilecek)
- ✅ LoginScreen test skip edildi (Sprint 3'te düzeltilecek)
- **Tarihsel baseline:** 256 → 257 pass (+1) (Haziran 2026 kaydı)
- **Güncel doğrulama:** 238 suite geçti / 2.494 test geçti; 3 suite ve 86 test koşullu skip
- **Güncel stress:** 10.000 sentetik kullanıcı, 0 hata, 12.642 log/sn
- **Güncel CI:** server lint/typecheck/test ve mobile regression scriptleri çalışıyor

---

## 📊 Mevcut Durum

| Metrik | Değer |
|---|---|
| Toplam kaynak kodu | 37,662 satır |
| App.tsx | 1,210 satır |
| medicineStore.ts | 1,947 satır |
| notifications.ts | 1,748 satır |
| **Güncel geçen test** | **2.494 / 2.580** |
| **Güncel suite** | **238 passed / 3 skipped** |
| **Mobile lint** | **0 error / 233 warning** |
| **Server lint** | **0 error / 0 warning** |
| **Release APK** | **assembleRelease + apksigner v2 başarılı** |

---

## 🚧 Yapılacak Sprintler (Sıralı)

### P1 — Yüksek
- **Sprint 3:** notifications.ts modüler bölünme (4-5 saat)
- **Sprint 4:** medicineStore slice mimarisi (6-8 saat)
- **Sprint 5:** useAlarmNavigation tam hook (2-3 saat)
- **Sprint 6:** navigateToAlarm DRY refactor (2 saat)
- **Sprint 7:** Test coverage %65 (6-8 saat)
- **Sprint 8:** AsyncStorage → SecureStore migration (3-4 saat)

### P2 — Orta
- **Sprint 9:** Performance optimizasyonu (4-5 saat)
- **Sprint 10:** Dependency cleanup (1 saat)
- **Sprint 11:** E2E Maestro workflow (4-6 saat)

### P3 — İyileştirme
- **Sprint 12-16:** Build, i18n, Caregiver, Crashlytics, Docs

---

## 👤 Kullanıcı Aksiyonu Gereken (Kritik)

1. **PR #1 review + merge** — https://github.com/edemiron/android_ilac_app/pull/1
2. **API key rotation** (Anthropic, Gemini, Firebase) — güvenlik için zorunlu
3. **Geçmiş commit temizliği** — `git filter-repo` ile `.env` geçmişini sil