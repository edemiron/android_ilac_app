# 🏛️ İlaç Hatırlatıcı — Sistem Mimarisi & Teknik Tasarım Dokümanı

**Son Güncelleme:** 2026-12-18
**Sürüm:** 2.5.1 (Production Release)
**Mimari Model:** GoF Presenter / Controller Pattern + Clean Layered Architecture
**Test Durumu:** 238 suite geçti / 2.494 test geçti; 3 suite ve 86 test koşullu skip + 10k stress testi 0 hata
**Dağıtım Durumu:** Debug ve release APK gerçek Gradle build ile üretildi; release APK v2 signing doğrulandı. Play Console/cihaz smoke bekliyor

---

## 📐 1. Mimari Prensipler ve Tasarım Desenleri

Uygulama, çoklu yapay zeka müdahalelerinden ve legacy kod kalıntılarından kaynaklanan monolit "God View" yapıları ortadan kaldırmak amacıyla katmanlı bir mimariye (Clean Architecture) ve **Presenter / Controller Tasarım Deseni**'ne dayanır:

1. **Separation of Concerns (İlgi Alanlarının Ayrımı):**
   * **View (Ekran / Komponent):** Salt görünüm katmanıdır. Doğrudan API/Store çağrıları veya karmaşık filtreleme mantıkları içermez. Sadece Presenter Hook'undan gelen prop'ları render eder.
   * **Presenter / Controller Hook (`use*Controller.ts`):** İş mantığını, veri formatlamasını, Zustand store etkileşimlerini, animasyonları ve yan etkileri yönetir.
   * **Modular Sub-components (`components/*`):** Her ekranın karmaşık kartları ve modal'ları kendi modüler bileşenlerine ayrılmıştır.
2. **Offline-First & Resilience:**
   * Tüm CRUD işlemleri yerel AsyncStorage/Zustand katmanında anında işlenir ve optimistic UI yaklaşımı uygulanır.
   * Ağ bağlantısı koptuğunda işlemler güvenli sıraya alınır; bağlantı sağlandığında `updatedAt` Last-Write-Wins ve 500-batch blokları ile Firestore'a senkronize edilir.
   * Zod şemaları ile buluttan gelen bozuk veya şüpheli veriler izole edilir.
3. **Kriptografik Güvenlik & Donanım İzolasyonu:**
   * PIN kodları 32-byte salt ve **10.000 Round SHA-256 Key Stretching** zinciri ile şifrelenir.
   * Şifreli veriler Android Keystore / iOS Keychain donanımında `expo-secure-store` ile saklanır.
   * Yan kanal (side-channel) saldırılarına karşı `constantTimeEqual` karşılaştırma kullanılır.
   * 5 ardışık başarısız denemede 5 dakika otomatik kilitleme (lockout) devreye girer.
   * Kilit katmanı (`AppLockLayer`) kök Stack'in `layout`'unda, açık ekrana göre çizilir. Tek istisna `Alarm` ekranıdır: çalan doz PIN'siz yanıtlanır; bu sırada alttaki ekranları `AppLockScreen` örter. Bakıcıya gelen SOS da PIN'siz görünür ama ayrı penceredir, katman yerinde kalır. Alarm ya da SOS açıkken parmak izi sorulmaz. Elle başlatılan siren (`sirenStore`) kilit ekranından susturulur; bu, uygulamayı açmaz. Katman açıkken altındaki ekranlar ekran okuyucuya da kapalıdır: hem okunmaz işaretlenir (`importantForAccessibility`) hem çizilmez (`opacity: 0`). Pencereleri (`Modal`) katman örtemez; bu yüzden hepsi `AppModal`'dan geçer ve kilitliyken çizilmez (doğrudan `Modal` ESLint'te yasak). Alarm ekranının kendi pencereleri ve bakıcıya gelen SOS istisnadır. Uyarılar `useAlert` ile açılır (yerel `Alert` de ESLint'te yasak); kilitliyken gizlendikleri için `Alarm` ekranında kullanılmaz. `Alarm`'a ilaç yanıtlamak dışında içerik ya da başka ekrana geçiş ekleme.

---

## 🗂️ 2. Proje Dizin Yapısı

```
mobile/
├── App.tsx                               # Ana Composition & Provider Layer
├── android/                              # Android Native Projesi (Gradle, Keystore, Proguard)
│   └── app/build/outputs/
│       ├── bundle/release/app-release.aab# Google Play Store Dağıtım Paketi (56.5 MB)
│       └── apk/release/app-release.apk   # Standalone Production APK (70.6 MB)
├── src/
│   ├── components/                       # Paylaşılan Atomik ve Moleküler UI Bileşenleri
│   │   ├── common/                       # ScreenHeader, ClinicalCard, ClinicalButton, SkipReasonModal...
│   │   ├── addMedicine/                  # ScheduleSelector, DrugInteractionWarningBanner, ReminderTimes...
│   │   ├── settings/                     # ProfileHeaderCard, DailyScheduleSection, AppearanceSection...
│   │   └── home/                         # SeniorHomeView, StatsGrid, TimeSlotGrid...
│   ├── contexts/                         # React Context Katmanı (Auth, Theme, Language, Alert)
│   ├── screens/                          # 20 Ekran (çoğu Presenter deseninde; HomeScreen/MedicinesScreen hâlâ ağır)
│   │   ├── HomeScreen/                   # useHomeController.ts + Modüler Zaman Çizelgesi
│   │   ├── StatisticsScreen/             # useStatisticsController.ts + HeroAdherenceCard, MonthCalendarView
│   │   ├── MedicinesScreen/              # useMedicinesController.ts + FilterChipRow, MedicineRow
│   │   ├── AlarmScreen/                  # useAlarmController.ts + Ses, Titreşim, TTS ve Notifee İzolasyonu
│   │   ├── SecurityScreen/               # useSecurityController.ts + PinFormView, AutoLockCard
│   │   ├── CaregiverScreen/              # useCaregiverController.ts + QRModal, PendingInvites
│   │   ├── DutyPharmacyScreen/           # useDutyPharmacyController.ts + GPS, Şehir ve Harita Arama
│   │   ├── TtsSettingsScreen/            # useTtsSettingsController.ts + Ses Seviyesi, Test Okuma
│   │   ├── SettingsScreen/               # useSettingsController.ts + 7 Bölümlü Modüler Ayar Kartları
│   │   ├── PermissionsScreen/            # usePermissionsController.ts + Android 12/14 İzin Rehberleri
│   │   ├── PremiumScreen/                # usePremiumController.ts + IAP Satın Alma & Planlar
│   │   ├── MedicineProspectusScreen/     # useMedicineProspectusController.ts + AI Prospektüs Görünümü
│   │   ├── InteractionsScreen/           # useInteractionsController.ts + Çapraz İlaç Çakışma Kartları
│   │   ├── LoginScreen/                  # useLoginController.ts + Google/Email/Guest Auth
│   │   ├── RegisterScreen/               # useRegisterController.ts + Kayıt Formu
│   │   ├── CaregiverInviteScreen/        # useCaregiverInviteController.ts + 8 Haneli Kod / QR Katılım
│   │   ├── AddMedicineScreen/            # useAddMedicineController.ts + 5 Kartlı Modüler İlaç Formu
│   │   ├── BarcodeScannerScreen/         # useBarcodeScannerController.ts + VisionCamera Entegrasyonu
│   │   └── OnboardingScreen/             # useOnboardingController.ts + Tanıtım Pager & İzin Akışı
│   ├── services/                         # Servis Katmanı
│   │   ├── firestoreSync.ts              # Optimistic Firestore Senkronizasyonu & Çakışma Çözümü
│   │   ├── authService.ts                # Firebase Auth & Google Sign-In
│   │   ├── pharmacyService.ts            # Nöbetçi Eczane GPS & İlçe Arama Servisi
│   │   ├── aiMedicineService.ts          # Gemini AI Prospektüs ve İlaç Analiz Motoru
│   │   ├── drugInteraction.ts            # Çapraz İlaç Etkileşim ve Uyarı Motoru
│   │   ├── backupRestoreService.ts       # JSON Veri Yedekleme ve Geri Yükleme
│   │   ├── pdfReportService.ts           # Doktor PDF Raporu Oluşturma
│   │   └── subscriptionService.ts        # Abonelik durumu (satın alma STUB — IAP kütüphanesi yok)
│   ├── stores/                           # Zustand Global Durum Yönetimi
│   │   ├── medicineStore.ts              # Ana Store Kompozisyonu
│   │   └── helpers/                      # builders, crud, dateTime, medicineLogs, reschedule, sanitize, snoozes, sync
│   ├── utils/                            # Yardımcı Araçlar ve Primitifler
│   │   ├── alarmSoundManager.ts          # Native Audio Instance & Memory Leak İzolasyonu
│   │   ├── advancedSpeech.ts             # TTS Motoru ve Tekrar Yöneticisi
│   │   ├── security/pinCrypto.ts         # 10.000 Round SHA-256 & Constant-Time Crypto
│   │   ├── notifications/                # Notifee Bildirim Kanalları ve Alarm Motoru
│   │   ├── timeCalculator.ts             # Doz Saatleri ve Zaman Dilimi Hesaplayıcı
│   │   └── logger.ts                     # Kapsamlı Scoped Loglama
│   └── __tests__/                        # 233 test paketi (bkz. üstteki ölçüm)
└── .github/workflows/
    └── ci.yml                            # GitHub Actions CI/CD (Test, Typecheck, Android Build)
```

---

## 🔄 3. Ekranların Presenter / Controller Dönüşümü

> Not: Aşağıdaki tablo 19 ekranı listeler; 20. ekran `NotificationCenterScreen` tabloda yok. `PremiumScreen` satırındaki "IAP satın alma" henüz gerçek değil.

| Ekran | Controller Hook | Modüler Alt Bileşenler | Sorumluluk |
| :--- | :--- | :--- | :--- |
| **`HomeScreen`** | `useHomeController` | `Header`, `SeniorHomeView`, `WeeklyCalendarStrip`, `TimeSlotGrid`, `TimeSlotModal` | Günlük ilaç doz takibi, kıdemli modu, zaman dilimi takibi |
| **`StatisticsScreen`** | `useStatisticsController` | `HeroAdherenceCard`, `WeeklyDoseTracker`, `MedicineBreakdownList`, `MonthCalendarView`, `DoctorReportCard` | Uyum istatistikleri, takvim görünümü, PDF rapor üretimi |
| **`MedicinesScreen`** | `useMedicinesController` | `FilterChipRow`, `MedicineRow`, `SelectionActionBar`, `MedicineEmptyState` | İlaç listeleme, çoklu seçim, arama, filtreleme, stok uyarısı |
| **`AlarmScreen`** | `useAlarmController` | `AlarmActionButtons`, `AlarmHeader`, `MedicineInfoCard` | Tam ekran alarm, ses/titreşim döngüsü, TTS motoru, erteleme |
| **`SecurityScreen`** | `useSecurityController` | `SecurityStatusCard`, `SecurityToggleCard`, `PinFormView`, `AutoLockCard`, `PinManagementCard` | PIN belirleme, biyometrik yetkilendirme, otomatik kilit |
| **`CaregiverScreen`** | `useCaregiverController` | `CaregiverInviteInputCard`, `PendingInvitesList`, `CaregiversList`, `CaregiverQRModal` | Bakıcı yönetimi, QR kod oluşturma, davet listesi |
| **`DutyPharmacyScreen`** | `useDutyPharmacyController` | `CitySelectorBar`, `GpsStatusBanner`, `PharmacySearchBar`, `DutyPharmacyCard` | Nöbetçi eczaneler, GPS konumu, telefon ve yol tarifi |
| **`TtsSettingsScreen`** | `useTtsSettingsController` | `TtsMainToggleCard`, `TtsVolumeCard`, `TtsRepeatCountCard`, `TtsOptionsCard`, `TtsPreviewCard` | Sesli hatırlatıcı ayarları, ses seviyesi, ses önizleme |
| **`SettingsScreen`** | `useSettingsController` | `ProfileSection`, `AccessibilitySection`, `DataSecuritySection`, `NotificationsSection` | Genel ayarlar, tema/dil seçimi, JSON yedekleme |
| **`PermissionsScreen`** | `usePermissionsController` | `PermissionsHeader`, `PermissionsInfoBox`, `PermissionItemRow`, `PermissionsActionButtons` | Alarm, bildirim, pil optimizasyonu, OEM rehberleri |
| **`PremiumScreen`** | `usePremiumController` | `PremiumHeader`, `PremiumFeaturesCard`, `PricingOptionCard`, `PremiumActionButtons`, `PremiumActiveView` | IAP paketleri, üyelik durumu, satın alma/restore |
| **`MedicineProspectusScreen`**| `useMedicineProspectusController`| `ProspectusHeader`, `ProspectusSectionCard`, `ProspectusErrorCard` | Gemini AI destekli prospektüs analizi ve doz rehberi |
| **`InteractionsScreen`** | `useInteractionsController` | `ActiveMedicinesCard`, `InteractionSummaryCard`, `InteractionDetailCard` | Çapraz ilaç etkileşimleri ve ciddiyet dereceleri |
| **`LoginScreen`** | `useLoginController` | `AuthHeader`, `SocialAuthButtons`, `AuthCard` | Firebase Auth, Google Sign-in, Misafir oturumu |
| **`RegisterScreen`** | `useRegisterController` | `AuthHeader`, `RegisterCard`, `SocialAuthButtons` | Yeni kullanıcı kaydı ve şifre validasyonu |
| **`CaregiverInviteScreen`** | `useCaregiverInviteController`| `CaregiverInviteCard`, `QrScannerModal` | Bakıcı davet kodu / QR ile eşleşme |
| **`AddMedicineScreen`** | `useAddMedicineController` | `BasicInfoCard`, `ScheduleSelector`, `ReminderTimes`, `AdvancedSettingsCard`, `DrugInteractionWarningBanner` | 5 kartlı modüler ilaç tanımlama ve etkileşim kontrolü |
| **`BarcodeScannerScreen`** | `useBarcodeScannerController` | `ScannerHeader`, `CameraPreviewView`, `ManualEntryModal` | VisionCamera ile barkod tarama ve manuel giriş |
| **`OnboardingScreen`** | `useOnboardingController` | `OnboardingQuizStep`, `OnboardingAnalysisResult` | İlk açılış tanıtımı ve kritik izin akışı |

---

## 🧪 4. Test Stratejisi ve Kalite Metrikleri

* **Birim & Entegrasyon Testleri:** Jest ile **238 suite**, **2.494 geçen test**; 3 suite / 86 test koşullu skip.
* **Kaos & Stres Testi (`stress10kUsers.test.ts`):** 10.000 sentetik kullanıcı, 30.000 ilaç, 364.000 log işleme, **12.642 log/sn throughput**, **0 hata**.
* **Kaynak & Bellek Denetimi (`resourceCleanupAudit.test.ts`):** Audio instance release, TTS listener teardown, unmount timer cleanup güvencesi.
* **Kriptografik Güvenlik Denetimi (`securityAudit.test.ts`):** 10.000 round SHA-256 stretching, constant-time equality, SecureStore şifreleme.
* **Offline Dayanıklılık Denetimi (`offlineResilience.test.ts`):** Ağ kesintisi kuyruğu, Zod şema koruması, 500-batch bloklama.

---

## 🚀 5. Sürekli Entegrasyon ve Dağıtım (CI/CD)

GitHub Actions workflow dosyası ([.github/workflows/ci.yml](.github/workflows/ci.yml)) ile:
1. **Server kalite kapıları:** ESLint, Prettier, TypeScript ve Jest smoke test.
2. **Mobile kalite kapıları:** ESLint, typecheck, settings/caregiver/critical regression paketleri ve coverage.
3. **Android Production Build:** Node 20 + Java Temurin JDK 17 ortamında `assembleRelease` (APK) ve `bundleRelease` (Google Play AAB) derlenerek artifact olarak arşivlenmesi.
4. **E2E:** Maestro workflow’u native Android kaynaklarını koruyarak emülatör üzerinde çalışır; yerel bağlı cihaz yoksa CI emülatörü kullanılır.