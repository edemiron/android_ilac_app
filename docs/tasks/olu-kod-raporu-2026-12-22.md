# Ölü Kod Raporu — 2026-12-22

**Commit:** 2be9186 · **Durum:** uygulandı (kesin ölü liste + K1, K5, K7, K8). Satır numaraları silme öncesine aittir. Sonuç: [arşiv kaydı](../archive/v2.5.1_2026-12-22_22-30_olu-kod-temizligi.md)

## Özet

| Liste | Adet | Satır |
|---|---|---|
| Kesin ölü: dosya (hemen silinebilir) | 23 | 2344 |
| Kesin ölü: dosya (K1 kararına bağlı) | 9 | 995 |
| Kesin ölü: canlı dosyalardaki fonksiyon, sabit, tip, stil | 271 | 1990 |
| Kesin ölü: native, sunucu, betik, bağımlılık | 11 | — |
| Sizin kararınız (K1–K12) | 52 | 3234 |
| Dokunma | 25 | — |

Mekanik temizlik: 187 gereksiz `export`, 151 gereksiz `React` importu, 36 kullanılmayan yerel değişken.

## Başlangıç ölçümü ve deneme silmesi

| Kontrol | Şimdi | 23 dosya silinince (geçici kopyada) |
|---|---|---|
| Tip denetimi | 0 hata | 0 hata |
| Lint | 0 hata, 269 uyarı | 0 hata, 262 uyarı |
| Mobil testler | 4.469 geçti, 69 atlandı | kalan testlerin hepsi geçti |
| Kapsama (satır) | %59,08 | %59,39 |
| Metro paketi | derlendi | derlendi |

Ölçülmeyenler: Firestore emülatör testleri (yerelde atlanıyor), Gradle release derlemesi, gerçek cihaz.

## Yöntem

1. Girişten başlayan sembol taraması ve knip. knip'in bulduğu 36 dosyanın 36'sı iki listede de var.
2. Gerçek Metro paketinin modül listesi.
3. 7 ajanla sınıflandırma, 2 ajanla çürütme turu. İkinci tur 4 kararı değiştirdi.

---

# 1. Kesin ölü

## 1.1 Hemen silinebilir dosyalar

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| U3 | `components/common/BatteryOptimizationCard.tsx` | (dosyanın tamamı) | 212 | Yalnız kendi testi import ediyor. Canlı karşılıkları SettingsScreen/components/BatteryOptimizationModal.tsx ve HomeScreen/components/AlarmHealthBanner.tsx. **Test:** __tests__/components/BatteryOptimizationCard.test.tsx tamamen silinir |
| U4 | `components/common/Chip.tsx` | (dosyanın tamamı) | 94 | rg ile hiçbir yerde import yok; yalnız kendi testi var. **Test:** __tests__/components/common/Chip.test.tsx tamamen silinir |
| U13 | `components/common/SegmentTabs.tsx` | (dosyanın tamamı) | 202 | Import eden yok; yalnız kendi testi ve typographyFloor listesi. Canlı karşılıkları NotificationSegmentControl, CaregiverRoleSegmentedControl. **Test:** __tests__/components/common/SegmentTabs.test.tsx tamamen silinir; typographyFloor.test.ts:23 satırı çıkar |
| U18 | `components/common/wheel/useScreenReader.ts` | (dosyanın tamamı) | 34 | useScreenReaderEnabled hiçbir yerde çağrılmıyor; yalnız wheel/index.ts:6 re-export'u. Barrel yüzünden bundle'a giriyor. |
| U22 | `components/settings/AboutSection.tsx` | (dosyanın tamamı) | 51 | Yalnız settings/index.ts:14 barrel'i; SettingsScreen kullanmıyor. Sürüm bilgisi HelpSupportSection'da. **Test:** SettingsScreen.test.tsx:175 mock satırı |
| U23 | `components/settings/AccountSection.tsx` | (dosyanın tamamı) | 93 | Yalnız settings/index.ts:13 barrel'i; hesap işlemleri ProfileSection ve AccountDetailsModal'da. **Test:** __tests__/components/settings/AccountSection.test.tsx tamamen; SettingsScreen.test.tsx:174 |
| U25 | `components/settings/BackupRestoreSection.tsx` | (dosyanın tamamı) | 50 | Yalnız settings/index.ts:16 barrel'i; canlı karşılığı DataSecuritySection.tsx. **Test:** SettingsScreen.test.tsx:173 mock satırı |
| U26 | `components/settings/CaregiverSection.tsx` | (dosyanın tamamı) | 419 | Yalnız settings/index.ts:15 barrel'i; bakıcı yönetimi CaregiverScreen'de, girişler NotificationsSection.tsx:743 ve HomeScreen.tsx:159. getInitials.ts Pill.tsx'te geçiyor, dokunma. **Test:** theme/touchTargetSizes.test.ts:91 ve :153 girdileri çıkarılır; SettingsScreen.test.tsx mock'u |
| U27 | `components/settings/OptionPicker.tsx` | (dosyanın tamamı) | 160 | Yalnız settings/index.ts:4 barrel'i ve SettingsScreen.test mock'u; hiçbir ekran kullanmıyor. **Test:** SettingsScreen.test.tsx:154 |
| U29 | `contexts/index.ts` | (dosyanın tamamı) | 10 | Hiçbir dosya 'contexts' barrel'inden import etmiyor; hepsi ThemeContext vb. dosyalara doğrudan gidiyor. Bundle'da yok. |
| U30 | `hooks/useAppVersion.ts` | (dosyanın tamamı) | 103 | Tek kullanan ölü AboutSection.tsx:8; sürüm bilgisini canlı ekranlar başka yoldan okuyor. **Test:** __tests__/hooks/useAppVersion.test.ts tamamen silinir |
| U31 | `screens/AddMedicineScreen/components/AdvancedAlarmCard.tsx` | (dosyanın tamamı) | 54 | Hiçbir yerde import yok; canlı AdvancedOptionsAccordion.tsx aynı bölümleri (AdvancedSettingsSection vb.) kullanıyor. |
| U32 | `screens/AddMedicineScreen/components/AppearanceCard.tsx` | (dosyanın tamamı) | 68 | Import yok; canlı karşılığı AdvancedOptionsAccordion.tsx:209-220 (ImagePickerSection, ColorPicker). |
| U33 | `screens/AddMedicineScreen/components/InventoryCard.tsx` | (dosyanın tamamı) | 88 | Import yok; canlı karşılığı AdvancedOptionsAccordion.tsx:244-261 (StockSection, ExpirySection). |
| U34 | `screens/CaregiverInviteScreen/components/CaregiverCodeBoxes.tsx` | (dosyanın tamamı) | 61 | Import yok; canlı CaregiverInviteScreen/components/CaregiverCodeInput.tsx kullanılıyor. |
| U35 | `screens/CaregiverScreen/index.ts` | (dosyanın tamamı) | 15 | './CaregiverScreen' CaregiverScreen.tsx dosyasına çözülür (dosya klasörden önce); klasör index'i bundle'da yok, testler de dosyaya gider. |
| U37 | `screens/NotificationCenterScreen/index.ts` | (dosyanın tamamı) | 8 | screens/index.ts:19 './NotificationCenterScreen' dosyasına çözülür; klasör index'i bundle'da yok, testler dosyaya gider. |
| U38 | `screens/OnboardingScreen/components/OnboardingSlide.tsx` | (dosyanın tamamı) | 93 | Import yok; OnboardingScreen OnboardingQuizStep/OnboardingAnalysisResult kullanıyor. |
| U39 | `screens/StatisticsScreen/components/AdherenceLineChart.tsx` | (dosyanın tamamı) | 86 | Import yok; StatisticsScreen HeroAdherenceCard, MonthCalendarView ve WeeklyDoseTracker ile yeniden tasarlanmış. |
| U40 | `screens/StatisticsScreen/components/DistributionBars.tsx` | (dosyanın tamamı) | 128 | Import yok; canlı StatisticsScreen MedicineBreakdownList vb. kullanıyor. |
| U41 | `screens/StatisticsScreen/components/RecentAdherenceHistory.tsx` | (dosyanın tamamı) | 170 | Import yok; canlı karşılığı StatisticsScreen WeeklyDoseTracker/MonthCalendarView. |
| U42 | `screens/StatisticsScreen/components/SummaryStatGrid.tsx` | (dosyanın tamamı) | 114 | Import yok; canlı karşılığı StatisticsScreen HeroAdherenceCard. |
| S44 | `services/index.ts` | (dosyanın tamamı) | 31 | services/index.ts barrel'ını hiçbir kaynak/test/script içe aktarmıyor (rg tüm kalıplar boş); bundle-modules.txt'de yok. **Test:** Yok. |

## 1.2 K1 kararına bağlı dosyalar

Bunları yalnız kullanılmayan A/B ana ekran düzeni kullanıyor.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| U7 | `components/common/EmptyState.tsx` | (dosyanın tamamı) | 149 | Yalnız ölü HomeScreenLayoutB.tsx ve barrel kullanıyor. Canlı karşılığı MedicinesScreen/components/MedicineEmptyState.tsx. **Test:** __tests__/components/EmptyState.test.tsx tamamen silinir; HomeScreenLayoutB.test.tsx B ile birlikte |
| U8 | `components/common/ErrorState.tsx` | (dosyanın tamamı) | 153 | Yalnız common/index.ts:12 barrel'i ve kendi testi import ediyor; bundle'da yok. **Test:** __tests__/components/ErrorState.test.tsx tamamen silinir |
| U11 | `components/common/MiniChart.tsx` | (dosyanın tamamı) | 149 | Yalnız ölü HomeScreenLayoutSwitcher.tsx:19 (tip) ve LayoutB ile barrel kullanıyor; bundle'da yok. **Test:** HomeScreenLayoutB.test.tsx içindeki MiniChart mock'u; kendi testi yok |
| U12 | `components/common/PillboxIllustration.tsx` | (dosyanın tamamı) | 102 | Yalnız ölü EmptyState.tsx:18 ve ölü OnboardingSlide.tsx:8 import ediyor; barrel'den çıkarılır. **Test:** EmptyState.test.tsx:19 mock'u (dosya zaten silinir) |
| U14 | `components/common/Skeleton.tsx` | (dosyanın tamamı) | 113 | Yalnız common/index.ts:5 barrel'inde; hiçbir tüketici yok, bundle'da yok. |
| U15 | `components/common/SkeletonListItem.tsx` | (dosyanın tamamı) | 143 | Yalnız ölü HomeScreenLayoutSwitcher.tsx:14 kullanıyor; bundle'da yok. **Test:** __tests__/components/common/SkeletonListItem.test.tsx tamamen silinir |
| U16 | `components/common/StatTile.tsx` | (dosyanın tamamı) | 84 | Yalnız common/index.ts:7 barrel'inde; tüketici yok. |
| U17 | `components/common/index.ts` | (dosyanın tamamı) | 33 | Barrel'i yalnız ölü HomeScreenLayoutB.tsx:35 import ediyor; MedicalIdModal wheel'e doğrudan gidiyor. Bundle'da yok. **Test:** HomeScreenLayoutB.test.tsx:77 mock'u (B ile silinir); commonFillContrast.test klasör gezdiği için etkilenmez |
| U36 | `screens/HomeScreen/components/SectionHeader.tsx` | (dosyanın tamamı) | 69 | Yalnız ölü HomeScreenLayoutB.tsx:28 kullanıyor; HomeScreen başka bileşenler kullanıyor. **Test:** __tests__/components/home/SectionHeader.test.tsx tamamen silinir |

## 1.3 Canlı dosyalardaki ölü bildirimler

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| M341 | `App.tsx:1713` | stil: securityContainer |  | App.tsx:1713 securityContainer yalnız tanım; kilit ekranı useSecurityGate + pinOverlay stiliyle çiziliyor. |
| A48 | `index.ts:245` | clearHandledAlarms | 8 | index.ts:245 clearHandledAlarms hiçbir yerde çağrılmıyor; kayıtlar zaten 5 dk TTL ve son 20 kayıtla kırpılıyor (index.ts:219,236). **Test:** yok |
| M342 | `components/addMedicine/AdvancedSettingsSection.tsx:211` | stil: barcodeInputContainer |  | barcodeInputContainer stili AdvancedSettingsSection.tsx:211 tanım dışında hiçbir yerde kullanılmıyor (styles[...] erişimi de yok). |
| M371 | `components/addMedicine/DosageInput.tsx` | Props.legacyDosage |  | DosageInput Props.legacyDosage destructure edilmiyor, BasicInfoCard.tsx:294-302 geçirmiyor; hiçbir kullanım yok. |
| M372 | `components/addMedicine/DosageInput.tsx` | Props.onLegacyDosageChange |  | onLegacyDosageChange da kullanılmıyor (DosageInput.tsx:62 sadece tip). |
| M343 | `components/addMedicine/ReminderTimes.tsx:286` | stil: previewNote |  | ReminderTimes.tsx:286 previewNote yalnız tanım; styles[...] dinamik erişim yok. |
| M344 | `components/addMedicine/ReminderTimes.tsx:292` | stil: timePickerContainer |  | timePickerContainer yalnız tanım (ReminderTimes.tsx:292), kullanım yok. |
| M345 | `components/addMedicine/ReminderTimes.tsx:298` | stil: timePickerHeader |  | timePickerHeader yalnız tanım (:298). |
| M346 | `components/addMedicine/ReminderTimes.tsx:307` | stil: timePickerTitle |  | timePickerTitle yalnız tanım (:307). |
| M347 | `components/addMedicine/ReminderTimes.tsx:312` | stil: timePickerCancel |  | timePickerCancel yalnız tanım (:312). |
| M348 | `components/addMedicine/ReminderTimes.tsx:316` | stil: timePickerConfirm |  | timePickerConfirm yalnız tanım (:316). |
| M349 | `components/addMedicine/VoiceAddMedicineModal.tsx:314` | stil: pulseCircle |  | VoiceAddMedicineModal.tsx:314 pulseCircle yalnız tanım; pulse animasyonu bilerek kaldırılmış (yorum :126,:145). |
| M350 | `components/barcodeScanner/styles.ts:33` | stil: camera |  | scannerStyles.camera kullanan yok: '.camera' grep'i src'de (test dahil) boş; BarcodeScannerScreen yalnız backButton kullanıyor. |
| M49 | `components/CaregiverEventBridge.tsx:654` | default | 1 | App.tsx:91 adlandırılmış import {CaregiverEventBridge} kullanıyor; default export'u import eden, lazy/require eden yok. |
| M50 | `components/common/ThemedText.tsx:195` | ThemedTextStyles | 1 | ThemedTextStyles ThemedText.tsx:195 export; yalnız ThemedText.test.tsx:34-60 kullanıyor, bileşen VARIANT_STYLES'ı doğrudan kullanıyor. **Test:** ThemedText.test.tsx ThemedTextStyles kullanan testler (~satır 50-60 ve devamı) VARIANT_STYLES üzerinden yeniden yazılır/silinir (kısmi) |
| M51 | `components/common/wheel/constants.ts:18` | VELOCITY_SETTLE_THRESHOLD | 1 | VELOCITY_SETTLE_THRESHOLD yalnız wheel/constants.ts:18; WheelColumn dahil kullanan yok (wheel/index.ts yalnız yeniden dışa aktarıyor). |
| M52 | `components/settings/DevTestSection.tsx:157` | default | 1 | DevTestSection default export'u import eden yok; SettingsScreen.tsx:21 ve index.ts:10 adlandırılmış import. |
| M53 | `components/settings/ProfileHeaderCard.tsx:283` | default | 1 | ProfileHeaderCard adlandırılmış export SettingsScreen.tsx:17'de kullanılıyor; default export'u alan yok. |
| M54 | `components/settings/SettingIcon.tsx:51` | default | 1 | SettingIcon default export'u import eden yok; SettingRow.tsx:11 ve index.ts:1 adlandırılmış import. |
| M55 | `components/settings/SettingsSection.tsx:98` | default | 1 | SettingsSection her yerde adlandırılmış import (AboutSection.tsx:4 vb.); default import yok, testte de adlandırılmış require. |
| M355 | `components/settings/styles.ts:18` | stil: section |  | settings/styles.ts section anahtarını yalnız SettingRow.test.tsx:115 okuyor; üretimde SettingsSection kendi yerel StyleSheet'ini kullanıyor. **Test:** SettingRow.test.tsx:115 expect(styles.section) satırı kaldırılır (kısmi) |
| M356 | `components/settings/styles.ts:32` | stil: sectionHeader |  | SettingsSection.tsx/DevTestSection.tsx sectionHeader'ı kendi yerel styles'ından alıyor; createSettingsStyles tüketicileri (SettingRow, PremiumCard, SettingsScreen) kullanmıyor. |
| M357 | `components/settings/styles.ts:41` | stil: sectionIcon |  | styles.sectionIcon createSettingsStyles tüketicilerinde yok; tek benzer kullanım ProspectusSectionCard'ın kendi stili. |
| M358 | `components/settings/styles.ts:45` | stil: sectionTitle |  | sectionTitle çağıranları (SettingsSection.tsx:33, DevTestSection.tsx:37) yerel StyleSheet kullanıyor, settings/styles.ts'i değil. |
| M359 | `components/settings/styles.ts:51` | stil: sectionDescription |  | sectionDescription hiçbir dosyada styles.sectionDescription olarak okunmuyor. |
| M360 | `components/settings/styles.ts:117` | stil: iconContainer |  | SettingIcon.tsx:27 kendi yerel iconContainer stilini kullanıyor; settings/styles.ts'inkine erişen yok. |
| M361 | `components/settings/styles.ts:125` | stil: pickerContainer |  | pickerContainer yalnız SettingRow.test.tsx:117'de okunuyor; OptionPicker.tsx kendi yerel StyleSheet'ini kullanıyor. **Test:** SettingRow.test.tsx:117 expect(styles.pickerContainer) satırı kaldırılır (kısmi) |
| M362 | `components/settings/styles.ts:134` | stil: pickerOption |  | pickerOption OptionPicker yerel stilinde; settings/styles.ts tüketicilerinde kullanım yok. |
| M363 | `components/settings/styles.ts:144` | stil: pickerOptionActive |  | pickerOptionActive için styles.pickerOptionActive okuması yok. |
| M364 | `components/settings/styles.ts:147` | stil: pickerOptionText |  | pickerOptionText için okuma yok; picker kendi stilini kullanıyor. |
| M365 | `components/settings/styles.ts:151` | stil: pickerOptionTextActive |  | pickerOptionTextActive için okuma yok. |
| M56 | `components/settings/styles.ts:161` | SettingsStyles | 1 | SettingsStyles tipi yalnız styles.ts:161 tanımı ve components/settings/index.ts:19 re-export; hiçbir yerde import edilmiyor. **Test:** yok; index.ts:19 re-export satırı da silinir |
| M57 | `components/settings/types.ts:34` | SettingsContextData | 7 | SettingsContextData yalnız components/settings/types.ts:34; barrel 'export type *' dışında başvuru yok. |
| M58 | `components/settings/types.ts:42` | TimePickerState | 6 | settings/types.ts:42 TimePickerState kullanılmıyor; ReminderTimes/useAddMedicine kendi types/addMedicine.types.ts sürümünü kullanıyor. |
| M59 | `components/settings/types.ts:49` | DropdownPickerState | 5 | DropdownPickerState yalnız settings/types.ts:49; başvuru yok. |
| M60 | `config/firebase.ts:108` | default | 1 | config/firebase default (app) import eden yok; tüm tüketiciler { db, auth } alıyor (regex React default importunda sınanıp çalıştığı doğrulandı). **Test:** jest.mock('../../config/firebase') mock'ları default'a bağımlı değil |
| M63 | `config/version.ts:23` | BUILD_DATE | 1 | BUILD_DATE yalnız config/version.ts:23; script/gradle/test okumuyor. new Date() modül yükleme zamanı, yanıltıcı 'build zamanı'. |
| M327 | `contexts/ThemeContext.tsx` | ThemeContext |  | ThemeContext dosya içinde kullanılıyor (ThemeContext.tsx:305,309,317); dışarıdan import eden yok, yalnız export kaldırılır. |
| M328 | `contexts/ThemeContext.tsx` | createThemedStyles |  | createThemedStyles yalnız tanım (ThemeContext.tsx:321) ve contexts/index.ts:1 yeniden dışa aktarımı; kullanan yok. |
| M64 | `domain/adherence.ts:43` | PLANNED_STATUSES | 1 | PLANNED_STATUSES adherence.ts:43 tanım + :124 re-export; hiçbir yerde (test dahil) kullanılmıyor, sayım countDoseOutcomes'ta satır içi. **Test:** yok |
| M65 | `domain/adherence.ts:111` | summarizeAdherenceForLocalDate | 7 | summarizeAdherenceForLocalDate yalnız adherence.test.ts; istatistik ekranı summarizeAdherence'i doğrudan kullanıyor (useStatisticsController.ts:110). **Test:** domain/adherence.test.ts ilgili describe silinir (kısmi) |
| M66 | `domain/adherence.ts:120` | isFullAdherenceDay | 3 | isFullAdherenceDay yalnız adherence.test.ts; seri/streak hesabında kullanan yok. **Test:** domain/adherence.test.ts ilgili describe silinir (kısmi) |
| M67 | `domain/settingsScope.ts:48` | DeviceLocalSettingKey | 1 | DeviceLocalSettingKey tipi settingsScope.ts:48 dışında kullanılmıyor; DEVICE_LOCAL_SETTING_KEYS ayrı ve kullanımda. |
| M68 | `domain/settingsScope.ts:86` | findLeakedDeviceLocalKeys | 3 | findLeakedDeviceLocalKeys yalnız teşhis amaçlı ve sadece testte; gerçek koruma stripDeviceLocalSettings(FromCloud) sync.ts:14 ve medicineStore.ts:119'da. **Test:** __tests__/domain/settingsScope.test.ts kısmen |
| M69 | `domain/wheelDateModel.ts:18` | ABSOLUTE_MAX_YEAR | 1 | ABSOLUTE_MAX_YEAR wheelDateModel.ts:18 tanımı dışında hiç geçmiyor (dosya içi dahil), test yok. **Test:** yok |
| M70 | `domain/wheelDateModel.ts:38` | MONTH_VALUES | 1 | MONTH_VALUES yalnız wheelDateModel.ts:38; kullanım ve test yok. **Test:** yok |
| M71 | `domain/wheelDateModel.ts:39` | DAY_VALUES | 1 | DAY_VALUES yalnız wheelDateModel.ts:39; kullanım ve test yok. **Test:** yok |
| M72 | `domain/wheelDateModel.ts:41` | isMonthSelectable | 5 | isMonthSelectable yalnız wheelDateModel.ts:41 tanımı; çağıran/test yok. **Test:** yok |
| M73 | `domain/wheelDateModel.ts:47` | isDaySelectable | 10 | isDaySelectable yalnız wheelDateModel.ts:47 tanımı; çağıran/test yok. **Test:** yok |
| M74 | `domain/wheelDateModel.ts:113` | MONTH_LABELS_TR_FULL | 14 | MONTH_LABELS_TR_FULL yalnız wheelDateModel.ts:113; başka başvuru yok. **Test:** yok |
| M75 | `domain/wheelDateModel.ts:128` | MONTH_LABELS_EN_FULL | 14 | MONTH_LABELS_EN_FULL yalnız wheelDateModel.ts:128; başka başvuru yok. **Test:** yok |
| M76 | `domain/wheelDateModel.ts:290` | WheelDateValidation | 13 | WheelDateValidation yalnız validateParts dönüş tipi (wheelDateModel.ts:290/315); validateParts ile birlikte ölü. **Test:** wheelDateModel.test.ts kısmen |
| M77 | `domain/wheelDateModel.ts:304` | WheelDateErrorCode | 1 | WheelDateErrorCode yalnız WheelDateValidation içinde (wheelDateModel.ts:299,304). **Test:** wheelDateModel.test.ts kısmen |
| M78 | `domain/wheelDateModel.ts:315` | validateParts | 24 | validateParts üretimde çağrılmıyor; picker/modal yalnız ageFromParts ve WheelColumnId alıyor; yalnız test kullanıyor. **Test:** __tests__/domain/wheelDateModel.test.ts kısmen (validateParts describe'ı) |
| M79 | `domain/wheelDateModel.ts:340` | shiftYears | 5 | shiftYears üretimde çağrılmıyor (grep yalnız tanım + test). **Test:** __tests__/domain/wheelDateModel.test.ts kısmen (shiftYears describe'ı) |
| M80 | `hooks/useAddMedicineHelpers.ts:101` | pickFirstDefined | 8 | pickFirstDefined yalnız extractRoutePrefills'ten çağrılıyor (satır 123); o ölü, kalan kullanım test. **Test:** useAddMedicineHelpers.test.ts kısmen |
| M81 | `hooks/useAddMedicineHelpers.ts:114` | RoutePrefillSource | 8 | RoutePrefillSource yalnız extractRoutePrefills imzası (useAddMedicineHelpers.ts:114,123). |
| M82 | `hooks/useAddMedicineHelpers.ts:123` | extractRoutePrefills | 7 | extractRoutePrefills üretimde çağrılmıyor; useAddMedicine/Controller helpers'tan başka fonksiyonlar alıyor. **Test:** useAddMedicineHelpers.test.ts kısmen |
| A83 | `hooks/useAlarmNavigation.ts:205` | usePendingAlarmTrigger | 11 | useAlarmNavigation.ts:205 usePendingAlarmTrigger repo genelinde tek geçiş; ne üretimde ne testte çağrılıyor, navigasyon başka yoldan yapılıyor. **Test:** yok |
| M86 | `hooks/useMedicineHelpers.ts:83` | normalizeMedicineTimes | 3 | normalizeMedicineTimes yalnız tanım + test; useMedicinePersistence yalnız adjustTimesForConflicts/sanitize*/isValidClockTime alıyor. **Test:** useMedicineHelpers.test.ts kısmen |
| M87 | `hooks/useMedicineHelpers.ts:91` | compareTimeStrings | 6 | compareTimeStrings yalnız tanım + test; üretimde çağıran yok. **Test:** useMedicineHelpers.test.ts kısmen |
| M90 | `hooks/useMedicineHelpers.ts:152` | summarizeFormState | 13 | summarizeFormState yalnız tanım + test; log'da bile çağrılmıyor. **Test:** useMedicineHelpers.extended.test.ts kısmen |
| A91 | `hooks/useOemShieldStatus.ts:78` | getOemShieldState | 3 | useOemShieldStatus.ts:78 getOemShieldState hiçbir dosyada kullanılmıyor (yalnız tanım); test de yok. **Test:** yok |
| A92 | `hooks/useOemShieldStatus.ts:225` | __resetOemShieldStatusForTests | 11 | useOemShieldStatus.ts:225 __resetOemShieldStatusForTests için test dahil hiçbir çağrı yok. **Test:** yok |
| M93 | `hooks/useSettingsHelpers.ts:72` | formatDateToTimeString | 3 | formatDateToTimeString yalnız useSettingsHelpers.test.ts:45-55; useSettingsScreen.ts:28-41 import listesinde yok. **Test:** useSettingsHelpers.test.ts: formatDateToTimeString describe bloğu silinir (kısmi) |
| M94 | `hooks/useSettingsHelpers.ts:99` | pickRandomItem | 3 | pickRandomItem yalnız generateRandomMedicines (test-only) ve testlerce çağrılıyor. **Test:** useSettingsHelpers.test.ts:94 pickRandomItem describe silinir (kısmi) |
| M95 | `hooks/useSettingsHelpers.ts:106` | generateRandomMedicines | 11 | generateRandomMedicines üretimde çağrılmıyor; useSettingsScreen TEST_* sabitlerini doğrudan kullanıyor. **Test:** useSettingsHelpers.test.ts:105 generateRandomMedicines describe silinir (kısmi) |
| M96 | `hooks/useSettingsHelpers.ts:128` | validateTheme | 6 | validateTheme yalnız testlerde; ayar doğrulaması syncDataValidator.ts zod şemasında yapılıyor. **Test:** useSettingsHelpers.test.ts:134 validateTheme describe silinir (kısmi) |
| M97 | `hooks/useSettingsHelpers.ts:138` | validateLanguage | 6 | validateLanguage yalnız useSettingsHelpers.test.ts:149; üretimde çağıran yok. **Test:** useSettingsHelpers.test.ts:149 describe silinir (kısmi) |
| M98 | `hooks/useSettingsHelpers.ts:149` | validateSnoozeDuration | 8 | validateSnoozeDuration yalnız testte; snoozeDuration sınırı syncDataValidator.ts:244 şemasında. **Test:** useSettingsHelpers.test.ts:161 describe silinir (kısmi) |
| M99 | `hooks/useSettingsHelpers.ts:161` | validateMaxSnoozeCount | 8 | validateMaxSnoozeCount yalnız testte; sınır syncDataValidator.ts:245 zod şemasında. **Test:** useSettingsHelpers.test.ts:187 describe silinir (kısmi) |
| M100 | `hooks/useSettingsHelpers.ts:173` | validateVolume | 8 | validateVolume yalnız useSettingsHelpers.test.ts:199; üretimde çağrılmıyor. **Test:** useSettingsHelpers.test.ts:199 describe silinir (kısmi) |
| M101 | `hooks/useSettingsHelpers.ts:205` | sanitizeSettings | 17 | sanitizeSettings yalnız useSettingsHelpers.test.ts:225-243; üretimde çağıran yok. **Test:** useSettingsHelpers.test.ts:225 describe silinir (kısmi) |
| M102 | `hooks/useSettingsHelpers.ts:250` | normalizeTimeString | 8 | normalizeTimeString yalnız useSettingsHelpers.extended.test.ts:44-65; üretimde çağıran yok. **Test:** useSettingsHelpers.extended.test.ts normalizeTimeString describe silinir (kısmi; dosyanın kalanı i18n label testleri) |
| A103 | `screens/AlarmScreen/helpers.ts:11` | DEFAULT_SNOOZE_DURATION | 1 | AlarmScreen/helpers.ts:11 yalnız ölü resolveSnoozeSettings (satır 112) kullanıyor; useAlarmController.ts:228 sabit 5 yazıyor. **Test:** AlarmScreen.helpers.test.ts kısmen: bu sabitin import/assert'leri çıkarılır |
| A104 | `screens/AlarmScreen/helpers.ts:12` | DEFAULT_MAX_SNOOZE_COUNT | 1 | helpers.ts:12 yalnız ölü resolveSnoozeSettings (satır 113) kullanıyor; controller useAlarmController.ts:229 sabit 3 yazıyor. **Test:** AlarmScreen.helpers.test.ts kısmen |
| A105 | `screens/AlarmScreen/helpers.ts:79` | formatCountdownText | 9 | formatCountdownText üretimde çağrılmıyor; geri sayım metni AlarmScreen bileşenlerinde başka yerde kuruluyor. **Test:** AlarmScreen.helpers.test.ts kısmen (describe bloğu silinir) |
| A106 | `screens/AlarmScreen/helpers.ts:92` | formatSnoozeRemainingText | 11 | formatSnoozeRemainingText üretimde hiçbir yerde çağrılmıyor; kalan hak resolveSnoozeRights ile hesaplanıyor (useAlarmController.ts:255). **Test:** AlarmScreen.helpers.test.ts kısmen |
| A107 | `screens/AlarmScreen/helpers.ts:107` | resolveSnoozeSettings | 9 | resolveSnoozeSettings üretimde çağrısız; controller `settings.snoozeDuration \|\| 5` ile (useAlarmController.ts:228-229) kendi varsayılanını uyguluyor. **Test:** AlarmScreen.helpers.test.ts kısmen |
| A108 | `screens/AlarmScreen/helpers.ts:168` | ALARM_TAKE_ACTION_LABELS | 13 | ALARM_TAKE_ACTION_LABELS hiçbir ekran/hook tarafından okunmuyor; yalnız test import ediyor. **Test:** AlarmScreen.helpers.test.ts kısmen |
| M109 | `screens/HomeScreen/types.ts:15` | SOFT_RED | 1 | SOFT_RED tüm depoda yalnız HomeScreen/types.ts:15; SeniorHomeView kendi SOS_PILL_BG sabitini kullanıyor. |
| M110 | `screens/HomeScreen/types.ts:16` | SOFT_RED_BG | 1 | SOFT_RED_BG tüm depoda yalnız HomeScreen/types.ts:16. |
| M111 | `screens/MedicinesScreen/helpers.ts:40` | getExpiryDetails | 16 | getExpiryDetails yalnız MedicinesScreen.helpers.test.ts; MedicineRow.tsx:48 getExpiryStatus/getExpiryColor'ı kullanıyor. **Test:** screens/MedicinesScreen.helpers.test.ts getExpiryDetails testleri silinir (kısmi) |
| M112 | `screens/MedicinesScreen/helpers.ts:214` | getRemainingDoseTimeFormatted | 30 | getRemainingDoseTimeFormatted tanım dışında hiçbir referans yok (test dahil). **Test:** yok |
| M113 | `screens/MedicinesScreen/helpers.ts:248` | getMedicineGradient | 7 | getMedicineGradient tanım dışında hiçbir referans yok (test dahil). **Test:** yok |
| M114 | `screens/MedicinesScreen/types.ts:9` | MedicinIconInfo | 1 | MedicinIconInfo tipi yalnız types.ts:9 tanımı; hiçbir referans yok. **Test:** yok |
| M115 | `screens/MedicinesScreen/types.ts:13` | ExpiryResult | 4 | ExpiryResult yalnız ölü getExpiryDetails dönüş tipi (helpers.ts:13,43). **Test:** yok |
| M116 | `screens/SecurityScreen/helpers.ts:33` | SecurityRequirementCheckResult | 4 | SecurityRequirementCheckResult yalnız checkSecurityRequirement dönüş tipi; o da yalnız testte. **Test:** SecurityScreen.helpers.test.ts checkSecurityRequirement describe (satır 58-92) silinir (kısmi) |
| M117 | `screens/SecurityScreen/helpers.ts:42` | checkSecurityRequirement | 17 | checkSecurityRequirement yalnız testte; aynı kural ve metin useSecurityController.ts:97-107'de satır içi uygulanıyor. **Test:** SecurityScreen.helpers.test.ts:58-92 silinir (kısmi) |
| M120 | `screens/SecurityScreen/helpers.ts:89` | LOCK_TIMEOUT_OPTIONS | 8 | LOCK_TIMEOUT_OPTIONS yalnız formatLockTimeoutLabel ve testte; AutoLockCard.tsx:68-71 kendi timeoutOptions listesini kullanıyor. **Test:** SecurityScreen.helpers.test.ts:135 describe silinir (kısmi) |
| M121 | `screens/SecurityScreen/helpers.ts:98` | formatLockTimeoutLabel | 5 | formatLockTimeoutLabel yalnız testte; AutoLockCard.tsx:71 etiketi satır içi üretiyor. **Test:** SecurityScreen.helpers.test.ts:118-131 silinir (kısmi; triggerHaptic kalır) |
| M122 | `screens/SettingsScreen/helpers.ts:18` | shouldTriggerDevMode | 10 | shouldTriggerDevMode yalnız test; useSettingsController.ts:23 yalnız DEV_MODE_TAP_COUNT ve isDevModeTapExpired alıyor. **Test:** SettingsScreen.helpers.test.ts kısmen |
| M123 | `screens/SettingsScreen/helpers.ts:39` | SETTINGS_SECTIONS | 7 | SETTINGS_SECTIONS yalnız helpers.ts:39 ve test; üretimde başvuru yok. **Test:** SettingsScreen.helpers.test.ts kısmen |
| M124 | `screens/SettingsScreen/helpers.ts:47` | SettingsSectionId | 1 | SettingsSectionId yalnız SETTINGS_SECTIONS'tan türetilmiş tip (helpers.ts:47); kullanan yok. |
| M125 | `screens/StatisticsScreen/chartHelpers.ts:30` | DailyStat | 5 | DailyStat yalnız buildChartData için chartHelpers.ts:30; controller kendi DailyStatItem'ını tanımlıyor. **Test:** StatisticsScreen.chartHelpers.test.ts kısmen |
| M126 | `screens/StatisticsScreen/chartHelpers.ts:36` | PieItem | 7 | PieItem yalnız buildPieData dönüş tipi (chartHelpers.ts:36); buildPieData ölü. |
| M127 | `screens/StatisticsScreen/chartHelpers.ts:49` | buildChartData | 13 | buildChartData üretimde çağrılmıyor; controller chartHelpers'tan yalnız findTopMissedTimes ve buildStatsDateRange alıyor (satır 33). **Test:** StatisticsScreen.chartHelpers.test.ts kısmen |
| M128 | `screens/StatisticsScreen/chartHelpers.ts:67` | buildPieData | 31 | buildPieData üretimde çağrılmıyor; yalnız test. **Test:** StatisticsScreen.chartHelpers.test.ts kısmen |
| M129 | `screens/StatisticsScreen/chartHelpers.ts:132` | isValidYMD | 3 | isValidYMD üretimde çağrılmıyor; yalnız test. **Test:** StatisticsScreen.chartHelpers.test.ts kısmen |
| M368 | `screens/StatisticsScreen/components/MonthCalendarView.tsx:837` | stil: weekdayText |  | MonthCalendarView.tsx:837 weekdayText yalnız tanım; başlıklar weekdayLabel (:190) ile çiziliyor. |
| M369 | `screens/StatisticsScreen/components/MonthCalendarView.tsx:860` | stil: selectedDayCell |  | selectedDayCell yalnız tanım (:860); seçili gün stili satır içi koşullarla veriliyor. |
| M370 | `screens/StatisticsScreen/components/MonthCalendarView.tsx:867` | stil: todayCell |  | todayCell yalnız tanım (:867); bugün stili isTodayDay koşuluyla satır içi (:206-240). |
| M130 | `screens/StatisticsScreen/helpers.ts:15` | DEFAULT_STATISTICS_DAYS | 1 | DEFAULT_STATISTICS_DAYS yalnız helpers.ts:15 + test; useStatisticsController yalnız buildMedicineBreakdown/countPendingDosesForDay/Period alıyor. **Test:** StatisticsScreen.helpers.test.ts kısmen |
| M131 | `screens/StatisticsScreen/helpers.ts:17` | PeriodConfig | 6 | PeriodConfig yalnız PERIOD_CONFIGS tipi (helpers.ts:17,24); o da ölü. **Test:** StatisticsScreen.helpers.test.ts kısmen |
| M132 | `screens/StatisticsScreen/helpers.ts:24` | PERIOD_CONFIGS | 14 | PERIOD_CONFIGS yalnız helpers.ts:24 ve test; ekranlar Period tipini kullanıyor, bu sabiti değil. **Test:** StatisticsScreen.helpers.test.ts kısmen |
| M133 | `screens/StatisticsScreen/helpers.ts:60` | getAdherenceLabel | 6 | getAdherenceLabel üretimde çağrılmıyor; ekranlar yalnız getAdherenceColor (HeroAdherenceCard.tsx:15). **Test:** StatisticsScreen.helpers.test.ts kısmen |
| M134 | `screens/StatisticsScreen/helpers.ts:70` | MedicineRanking | 8 | MedicineRanking yalnız helpers.ts:70; başvuru yok. |
| M135 | `screens/StatisticsScreen/helpers.ts:82` | calculateAdherenceRate | 4 | Bu calculateAdherenceRate (helpers.ts:82) ölü; medicineStore.ts:69 stores/helpers/dateTime.ts:71'deki aynı adlı farklı fonksiyonu kullanıyor. adherence.ts:13 de 'çağıran 0' diyor. **Test:** StatisticsScreen.helpers.test.ts kısmen (calculateAdherenceRate describe'ı); medicineStoreHelpers*.test ve stress10kUsers dateTime sürümünü kullanıyor, etkilenmez |
| M136 | `screens/StatisticsScreen/helpers.ts:90` | ADHERENCE_LEGEND | 5 | ADHERENCE_LEGEND yalnız helpers.ts:90 ve test; UI kullanmıyor. **Test:** StatisticsScreen.helpers.test.ts kısmen |
| M137 | `screens/StatisticsScreen/helpers.ts:96` | STREAK_LABELS | 6 | STREAK_LABELS yalnız helpers.ts:96 ve test; UI kullanmıyor. **Test:** StatisticsScreen.helpers.test.ts kısmen |
| S138 | `services/aiMedicineHelpers.ts:14` | createBarcodeSearchPrompt | 32 | createBarcodeSearchPrompt yalnız createSearchPrompt takma adıyla searchMedicineByBarcodeAI'de kullanılıyor; orchestrator'da AI araması bilerek kaldırıldı ('güvenilir sonuç vermiyordu'). **Test:** aiMedicineHelpers.test.ts kısmen: createBarcodeSearchPrompt describe (21-32) ve import silinir |
| S139 | `services/aiMedicineHelpers.ts:50` | createNameSearchPrompt | 22 | createNameSearchPrompt yalnız searchMedicineByNameAI'de kullanılıyor (aiMedicineService.ts:136), o da üretimde çağrılmıyor. **Test:** aiMedicineHelpers.test.ts kısmen: createNameSearchPrompt describe (33-~45) silinir |
| S140 | `services/aiMedicineHelpers.ts:129` | parseBarcodeSearchResponse | 49 | parseBarcodeSearchResponse yalnız parseAIResponse takma adıyla barkod AI aramasında kullanılıyor; üretimde çağıran yok. parseNameSearchResponse ise parseProspectusResponse olarak CANLI, ona dokunma. **Test:** aiMedicineHelpers.test.ts kısmen: parseBarcodeSearchResponse describe (93-~136) silinir |
| S141 | `services/aiMedicineHelpers.ts:230` | trimMedicineFields | 8 | trimMedicineFields tanımı dışında hiçbir kaynakta geçmiyor; yalnız helpers testinde çağrılıyor. **Test:** aiMedicineHelpers.test.ts kısmen: trimMedicineFields describe (137-~160) silinir |
| S142 | `services/aiMedicineHelpers.ts:308` | createSearchPrompt | 1 | createSearchPrompt yalnız searchMedicineByBarcodeAI'de (aiMedicineService.ts:111) kullanılıyor; o fonksiyon üretimde çağrılmıyor. **Test:** aiMedicineHelpers.test.ts kısmen: 'createSearchPrompt is alias' testi (162-~170) silinir |
| S143 | `services/aiMedicineHelpers.ts:315` | parseAIResponse | 1 | parseAIResponse yalnız ölü searchMedicineByBarcodeAI içinde (aiMedicineService.ts:120) kullanılıyor. **Test:** aiMedicineHelpers.test.ts kısmen: 'parseAIResponse is alias' testi (180-~190) ve import silinir |
| S144 | `services/aiMedicineService.ts:108` | searchMedicineByBarcodeAI | 19 | Yalnız test-only searchMedicineByBarcodeAIService sarmalayıcısı çağırıyor; orchestrator AI aramasını bilerek kapattı (medicineSearchOrchestrator.ts:21-22). **Test:** aiMedicineService.service.test.ts tamamen (S146-148 ile); aiGuard/aiClinicalSafety testleri kaynak metin taradığı için etkilenmez |
| S145 | `services/aiMedicineService.ts:133` | searchMedicineByNameAI | 19 | searchMedicineByNameAI üretimde çağrılmıyor; yalnız quotaLog testi ve ölü Service sarmalayıcısı kullanıyor. **Test:** aiMedicineService.quotaLog.test.ts: aynı kota-log davranışını canlı bir fonksiyona (getMedicineInfoAI) taşıyarak yeniden yönlendir; aiMedicineService.service.test.ts tamamen |
| S146 | `services/aiMedicineService.ts:195` | searchMedicineByBarcodeAIService | 7 | searchMedicineByBarcodeAIService hiçbir üretim dosyasında yok; yalnız 'export edilmiş mi' testi var. **Test:** aiMedicineService.service.test.ts tamamen silinir |
| S147 | `services/aiMedicineService.ts:206` | searchMedicineByNameAIService | 7 | searchMedicineByNameAIService hiçbir üretim dosyasında yok; yalnız typeof testi var. **Test:** aiMedicineService.service.test.ts tamamen silinir |
| S148 | `services/aiMedicineService.ts:217` | getMedicineInfoAIService | 8 | getMedicineInfoAIService çağıranı yok; ekran doğrudan getMedicineInfoAI kullanıyor (useMedicineProspectusController.ts:13). Üçlü sarmalayıcı silinince './types' withServiceResult import'u kalkar. **Test:** aiMedicineService.service.test.ts tamamen silinir |
| S153 | `services/authService.ts:113` | GOOGLE_CLIENT_ID | 10 | GOOGLE_CLIENT_ID hiçbir dosyada import edilmiyor; GoogleSignin Android'de yalnız webClientId istiyor, androidClientId tüketicisi yok. **Test:** yok |
| S154 | `services/authService.ts:227` | loginAnonymously | 16 | Misafir girişi AuthContext.tsx:302 ile yerel 'guest_local_user' olarak yapılıyor; signInAnonymously hiçbir yerden çağrılmıyor ve firestore.rules:106 anonim kullanıcıyı dışlıyor. **Test:** yok |
| S155 | `services/authService.ts:281` | deleteAccount | 7 | Hesap silme useAccountDeletion.ts:76 ile requestServerAccountDeletion'ı doğrudan çağırıyor; authService.deleteAccount hiçbir yerde çağrılmıyor, 'geriye dönük uyumluluk' sarmalayıcısı. **Test:** authService.test.ts kısmen: deleteAccount describe (208-240) ve import satırı silinir; sunucu silme davranışı useAccountDeletion testinde kalır |
| S156 | `services/authService.ts:290` | getCurrentUser | 11 | getCurrentUser için src, index.ts ve server'da çağıran yok; AuthContext subscribeToAuthChanges kullanıyor. **Test:** authService.test.ts kısmen: getCurrentUser describe (241-) ve import satırı silinir |
| S157 | `services/authService.ts:338` | signInWithGoogleNative | 39 | signInWithGoogleNative hiçbir yerden çağrılmıyor; AuthContext.loginWithGoogleProvider (222-234) aynı akışı GoogleSignin ile kendisi yürütüyor, yinelenen kod. **Test:** yok |
| S158 | `services/backupRestoreService.ts:232` | base64ToUtf8 | 46 | Üretimde çağıran yok; yedek dışa aktarma utf8ToBase64 kullanıyor (backupRestoreService.ts:291), geri yükleme base64 çözmüyor. **Test:** backupRestoreService.test.ts: satır 184-192 gidiş-dönüş testi ve import; utf8ToBase64 için sabit çıktı testine çevrilmeli. |
| S159 | `services/caregiverHelpers.ts:67` | isValidCaregiverEmail | 5 | Üretimde çağıran yok; bakıcı daveti kodla çalışıyor, e-posta doğrulaması hiçbir akışta yok. **Test:** caregiverHelpers.test.ts: isValidCaregiverEmail describe bloğu (satır 96~) silinir. |
| S160 | `services/caregiverHelpers.ts:76` | calculateInviteExpiry | 5 | Üretimde çağıran yok; son kullanma süresini sunucu yazıyor (caregiverService INVITE_EXPIRY_DAYS yalnız tanım). **Test:** caregiverHelpers.test.ts: calculateInviteExpiry bloğu (satır 130~) silinir. |
| S161 | `services/caregiverHelpers.ts:85` | isInviteExpired | 4 | Yalnız ölü filterNonExpiredInvites çağırıyor (caregiverHelpers.ts:263); UI satır içi kontrol yapıyor (PendingInvitesList.tsx:54). **Test:** caregiverHelpers.test.ts: isInviteExpired bloğu (satır 144~) silinir. |
| S162 | `services/caregiverHelpers.ts:155` | CaregiverStatusNormalized | 1 | Yalnız normalizeCaregiverStatus dönüş tipi; başka kullanıcı yok. **Test:** Yok. |
| S163 | `services/caregiverHelpers.ts:157` | normalizeCaregiverStatus | 13 | Üretimde çağıran yok. **Test:** caregiverHelpers.test.ts: normalizeCaregiverStatus bloğu (satır 189~) silinir. |
| S164 | `services/caregiverHelpers.ts:175` | hasCaregiverPermission | 7 | Üretim kodu izinleri doğrudan okuyor (CaregiverPatientsList.tsx:44,52; CaregiverEventBridge.tsx:159); güvenlik zorlaması firestore.rules ve sunucuda. **Test:** caregiverHelpers.test.ts: hasCaregiverPermission bloğu (satır 204~) silinir. |
| S165 | `services/caregiverHelpers.ts:241` | CaregiverWithToken | 4 | Yalnız ölü filterCaregiversWithFcmToken tarafından kullanılıyor. **Test:** Yok. |
| S166 | `services/caregiverHelpers.ts:246` | filterCaregiversWithFcmToken | 3 | Üretimde çağıran yok; token doğrulama isValidFcmToken ile yapılıyor (caregiverService.ts:726). **Test:** caregiverHelpers.test.ts: filterCaregiversWithFcmToken bloğu (satır 292~) silinir. |
| S167 | `services/caregiverHelpers.ts:254` | InvitationWithExpiry | 4 | Yalnız ölü filterNonExpiredInvites tarafından kullanılıyor. **Test:** Yok. |
| S168 | `services/caregiverHelpers.ts:259` | filterNonExpiredInvites | 6 | Üretimde çağıran yok. **Test:** caregiverHelpers.test.ts: filterNonExpiredInvites bloğu (satır 336~) silinir. |
| M331 | `services/caregiverNotificationService.ts` | subscribeToPatientTopics |  | subscribeToPatientTopics no-op; çağıran yok, yalnız CaregiverEventBridge.tsx:179 yorumunda geçiyor (v1.8.5 topic sızıntısı kaldırıldı). **Test:** yok |
| M333 | `services/caregiverNotificationService.ts` | getStoredFcmToken |  | getStoredFcmToken tanımı dışında hiçbir referans yok (üretim/test); token yazılıyor ama okuyan yok. **Test:** yok |
| S176 | `services/caregiverService.ts:75` | cleanUndefined | 9 | cleanUndefined modül-özel, tanımı dışında hiçbir yerde çağrılmıyor. **Test:** yok |
| S177 | `services/caregiverService.ts:86` | INVITE_EXPIRY_DAYS | 1 | INVITE_EXPIRY_DAYS modül-özel ve okunmuyor; davet süresi sunucuda (inviteService.js:53) ve caregiverHelpers.calculateInviteExpiry'de belirleniyor. **Test:** yok |
| S178 | `services/drugInteraction.ts:425` | checkInteraction | 25 | Yalnız ölü checkInteractionService sarmalayıcısı çağırıyor (drugInteraction.ts:784); UI checkInteractions/checkMultipleInteractions kullanıyor. **Test:** drugInteraction.test.ts yalnız yorumda anıyor, etkilenmez; drugInteraction.service.test.ts ile birlikte. |
| S179 | `services/drugInteraction.ts:756` | getRxCuiForDrugService | 7 | Service sarmalayıcısı; üretimde hiçbir çağıran yok (rg yalnız tanım). **Test:** drugInteraction.service.test.ts tamamen silinir. |
| S180 | `services/drugInteraction.ts:768` | checkInteractionsFromAPIService | 8 | Service sarmalayıcısı; üretimde çağıran yok. **Test:** drugInteraction.service.test.ts tamamen silinir. |
| S181 | `services/drugInteraction.ts:780` | checkInteractionService | 8 | Service sarmalayıcısı; üretimde çağıran yok. **Test:** drugInteraction.service.test.ts tamamen silinir. |
| S182 | `services/drugInteraction.ts:792` | checkMultipleInteractionsService | 7 | Service sarmalayıcısı; üretimde çağıran yok. **Test:** drugInteraction.service.test.ts tamamen silinir. |
| S183 | `services/drugInteraction.ts:803` | checkInteractionLocalService | 7 | Service sarmalayıcısı; üretimde çağıran yok (UI checkInteractionLocal kullanıyor: DrugInteractionWarningBanner.tsx:4). **Test:** drugInteraction.service.test.ts tamamen silinir; ./types import'u da düşer. |
| S184 | `services/firestoreSync.ts:610` | DEFAULT_SETTINGS | 32 | DEFAULT_SETTINGS modül-özel ve okunmuyor; firestoreSync.ts:767 yorumu bilerek kullanımdan kaldırıldığını söylüyor (yerel ayarları eziyordu). UserSettings importu başka yerlerde kullanılıyor. **Test:** yok |
| S185 | `services/firestoreSyncHelpers.ts:27` | BatchOperationType | 1 | BatchOperationType yalnız BatchOperation ile birlikte kullanılıyor; firestoreSync.ts yalnız FIRESTORE_BATCH_LIMIT ve build*Ref alıyor (satır 41-47). **Test:** yok |
| S186 | `services/firestoreSyncHelpers.ts:29` | BatchOperation | 5 | BatchOperation yalnız countBatchOperations içinde kullanılıyor; üretimde (bundle) hiçbir tüketici yok, testte de import edilmiyor. **Test:** yok |
| S187 | `services/firestoreSyncHelpers.ts:39` | chunkArray | 10 | chunkArray yalnız firestoreSyncHelpers.test.ts'te çağrılıyor; firestoreSync.ts yorumda anıyor, import etmiyor. **Test:** firestoreSyncHelpers.test.ts kısmen: chunkArray describe bloğu (46-74) ve import satırı silinir |
| S188 | `services/firestoreSyncHelpers.ts:53` | countBatchOperations | 9 | countBatchOperations üretimde çağrılmıyor; yalnız firestoreSyncHelpers.test.ts'te kullanılıyor. **Test:** firestoreSyncHelpers.test.ts kısmen: countBatchOperations describe (75-95) silinir |
| S189 | `services/firestoreSyncHelpers.ts:66` | calculateBatchCount | 7 | calculateBatchCount üretimde çağrılmıyor; yalnız firestoreSyncHelpers.test.ts'te kullanılıyor. **Test:** firestoreSyncHelpers.test.ts kısmen: calculateBatchCount describe (96-116) silinir |
| S190 | `services/firestoreSyncHelpers.ts:80` | FIRESTORE_PATHS | 11 | FIRESTORE_PATHS sabiti src, server, scripts ve CI'da hiçbir yerde okunmuyor; yalnız helpers testinde. **Test:** firestoreSyncHelpers.test.ts kısmen: FIRESTORE_PATHS describe (117-137) silinir |
| S191 | `services/firestoreSyncHelpers.ts:96` | extractUserIdFromPath | 5 | extractUserIdFromPath üretimde çağrılmıyor; yalnız helpers testinde. **Test:** firestoreSyncHelpers.test.ts kısmen: extractUserIdFromPath describe (138-151) silinir |
| S192 | `services/firestoreSyncHelpers.ts:113` | getUserDocRef | 3 | getUserDocRef hiçbir yerden çağrılmıyor; Sprint 13.2'de build*Ref(db,userId) ile değiştirildi (firestoreSync.ts:33-39 yorum). **Test:** yok |
| S193 | `services/firestoreSyncHelpers.ts:120` | getMedicinesRef | 3 | getMedicinesRef kullanılmıyor; yerine buildMedicinesCollectionRef kullanılıyor (firestoreSync.ts:42). Eşleşen adlar yalnız yorumlarda. **Test:** yok |
| S194 | `services/firestoreSyncHelpers.ts:127` | getReminderTimesRef | 3 | getReminderTimesRef kullanılmıyor; yerini buildReminderTimesCollectionRef aldı, tüketicisi yok. **Test:** yok |
| S195 | `services/firestoreSyncHelpers.ts:134` | getMedicineLogsRef | 3 | getMedicineLogsRef kullanılmıyor; yerini buildMedicineLogsCollectionRef aldı, tüketicisi yok. **Test:** yok |
| S196 | `services/firestoreSyncHelpers.ts:141` | getSettingsDocRef | 9 | getSettingsDocRef kullanılmıyor; yerini buildSettingsDocRef aldı (firestoreSync.ts:44). Silinince helpers'taki config/firebase db import'u da gereksiz kalır. **Test:** firestoreSyncHelpers.test.ts: jest.mock('../../config/firebase') gereksizleşir, kaldırılabilir |
| S197 | `services/firestoreSyncHelpers.ts:162` | FirestoreRefBuilder | 4 | FirestoreRefBuilder arayüzü hiçbir yerde kullanılmıyor (yalnız tanımı); knip de onaylıyor. **Test:** yok |
| S198 | `services/globalMedicineService.ts:50` | getMedicineByBarcode | 3 | Yalnız services/index.ts barrel'ında; barrel hiçbir yerden içe aktarılmıyor. searchByBarcode'un takma adı. **Test:** Test yok. |
| S199 | `services/globalMedicineService.ts:200` | updateMedicine | 12 | Barrel dışında çağıran yok; globalMedicines koleksiyonu firestore.rules:319'da 'write: if false', istemciden zaten çalışmaz. medicineStore.updateMedicine ayrı şey. **Test:** Test yok. |
| S200 | `services/globalMedicineService.ts:218` | verifyMedicine | 12 | Çağıran yok; admin onayı istemciden yapılamaz (firestore.rules:319 write false). **Test:** Test yok. |
| S202 | `services/globalMedicineService.ts:266` | barcodeExists | 4 | Barrel dışında çağıran yok; searchByBarcode(...) !== null sarmalayıcısı. **Test:** Test yok. |
| S203 | `services/localMedicineImage.ts:16` | isRemoteMedicineImageUri | 4 | rg yalnız tanım; yalnız kardeş isLocalMedicineImageUri kullanılıyor (stores/helpers/sync.ts:10,57). **Test:** Test yok. |
| S205 | `services/medicineSearchOrchestrator.ts:350` | getCacheStatus | 13 | getCacheStatus yalnız default export nesnesinde; hiçbir yerden çağrılmıyor. Silinirse getTITCKCacheCount/isTITCKCacheValid test-only kalır (turkishMedicineService.test.ts). **Test:** yok |
| S206 | `services/medicineSearchOrchestrator.ts:366` | default | 6 | Orchestrator'a yalnız adlandırılmış import yapılıyor (useBarcodeScanner.ts:8, MedicineResultModal.tsx:5, types.ts:2); varsayılan export'u kullanan import yok. **Test:** yok |
| S207 | `services/patientRemoteReminderService.ts:131` | getCurrentActivePatientReminder | 3 | getCurrentActivePatientReminder için çağıran yok; modal subscribeToActivePatientReminder ve clearCurrentActivePatientReminder kullanıyor (PatientFullScreenReminderModal.tsx:24-25). **Test:** yok |
| S208 | `services/pdfReportHelpers.ts:100` | sanitizeFilename | 14 | Yalnız ölü buildReportFilename çağırıyor; pdfReportService sabit ad kullanıyor (pdfReportService.ts:494). **Test:** pdfReportHelpers.test.ts: sanitizeFilename bloğu (satır 76~); securityVulnerabilityAudit.test.ts: sanitizeFilename import'u ve dosya adı güvenliği testleri (satır ~105-131) silinir. |
| S209 | `services/pdfReportHelpers.ts:118` | buildReportFilename | 15 | Üretimde çağıran yok; rapor dosya adı satır içi üretiliyor (pdfReportService.ts:494). **Test:** pdfReportHelpers.test.ts: buildReportFilename bloğu (satır 99~) silinir. |
| S210 | `services/qrCodeService.ts:66` | QRCodeTheme | 5 | Yalnız getDefaultQRTheme dönüş tipi; QR modalı renkleri doğrudan veriyor (CaregiverQRModal.tsx:55-59). **Test:** Yok (testte tip import'u yok). |
| S211 | `services/qrCodeService.ts:75` | getDefaultQRTheme | 7 | Üretimde çağıran yok; CaregiverQRModal tema renklerini kendisi veriyor. **Test:** qrCodeService.test.ts: getDefaultQRTheme describe bloğu (satır 77~) ve import silinir. |
| S212 | `services/qrCodeService.ts:86` | validateInviteCodeForQR | 11 | Üretimde çağıran yok; davet kodu doğrulaması isValidInviteCode ile yapılıyor (useCaregiverController.ts:19). **Test:** qrCodeService.test.ts: validateInviteCodeForQR bloğu (satır 54~) ve import silinir. |
| S213 | `services/turkishMedicineService.ts:18` | OpenFoodFactsProduct | 11 | OpenFoodFactsProduct yalnız searchOpenFoodFacts/OpenFoodFactsResponse içinde (turkishMedicineService.ts:34,59); o fonksiyon üretimde çağrılmıyor. **Test:** Test yok; S215 ile birlikte silinir. |
| S214 | `services/turkishMedicineService.ts:30` | OpenFoodFactsResponse | 6 | OpenFoodFactsResponse yalnız searchOpenFoodFacts içinde kullanılıyor (satır 59); fonksiyon ölü. **Test:** Test yok. |
| S215 | `services/turkishMedicineService.ts:41` | searchOpenFoodFacts | 52 | Orkestratör OFF'u bilerek kaldırmış (medicineSearchOrchestrator.ts:32 'AI ve Open Food Facts kaldırıldı'); üretimde çağıran yok, yalnız test. **Test:** turkishMedicineService.test.ts: 'searchOpenFoodFacts' describe bloğu (satır 42~) ve import silinir; dosya kalır. |
| S219 | `services/turkishMedicineService.ts:194` | isTITCKCacheValid | 13 | Yalnız orkestratör getCacheStatus (medicineSearchOrchestrator.ts:356) çağırıyor; getCacheStatus'u da hiçbir yer çağırmıyor. Zaman damgasını yalnız updateTITCKCache yazar. **Test:** turkishMedicineService.test.ts: isTITCKCacheValid bloğu kısmen silinir. getCacheStatus ile birlikte kaldırılmalı. |
| S220 | `services/turkishMedicineService.ts:211` | getTITCKCacheCount | 18 | Yalnız kullanılmayan getCacheStatus çağırıyor (medicineSearchOrchestrator.ts:355); başka çağıran yok. **Test:** turkishMedicineService.test.ts: getTITCKCacheCount bloğu kısmen silinir. |
| S223 | `services/turkishMedicineService.ts:571` | detectCountry | 24 | Yalnız searchOpenFoodFacts içinde çağrılıyor (satır 85); o fonksiyon ölü. **Test:** Test yok. |
| S224 | `services/turkishMedicineService.ts:598` | default | 10 | Varsayılan export nesnesini hiçbir yer içe aktarmıyor; orkestratör `import * as` ile, test adlandırılmış importla kullanıyor. Knip diğer dosyaları gürültü. **Test:** Test etkilenmez. |
| S225 | `services/types.ts:58` | toServiceError | 16 | Yalnız test çağırıyor; withServiceResult hatayı err() ile satır içi normalize ediyor (types.ts:111-116). **Test:** types.test.ts: toServiceError describe bloğu (satır 46-73) ve import silinir. |
| A226 | `services/widgetService.ts:134` | updateWidgetFromStore | 17 | updateWidgetFromStore çağrısız; widget medicineStore.ts:819,893,997... içinde doğrudan updateWidgetData ile, açılışta refreshWidget ile güncelleniyor. **Test:** yok |
| A227 | `services/widgetService.ts:204` | setupWidgetSync | 7 | setupWidgetSync çağrısız; yalnız updateWidgetData'ya sarmalayıcı (widgetService.ts:204). Kotlin köprüsü updateWidgetData üzerinden çalışıyor, etkilenmez. **Test:** yok |
| M228 | `stores/helpers/builders.ts:22` | createMedicineTimestamps | 4 | createMedicineTimestamps yalnız testlerde (buildersHelpers, medicineStoreHelpers, snoozesHelpers testleri). **Test:** buildersHelpers.test.ts:198, medicineStoreHelpers.test.ts:276, snoozesHelpers.test.ts:173 kısmi |
| M229 | `stores/helpers/builders.ts:31` | buildSyncSuccessPatch | 11 | buildSyncSuccessPatch yalnız testlerde; üretimde çağıran yok. **Test:** buildersHelpers.test.ts:72, medicineStoreHelpers.test.ts:287, snoozesHelpers.test.ts:147, Sprint34.test.ts:60 kısmi |
| M230 | `stores/helpers/builders.ts:196` | countWhere | 7 | countWhere yalnız Sprint30.test.ts:41 ve snoozesHelpers.test.ts:147-150'de kullanılıyor. **Test:** Sprint30.test.ts:41-61 describe silinir; snoozesHelpers.test.ts:147-150 satırları kısmi |
| M231 | `stores/helpers/builders.ts:248` | buildCaregiverNotificationArgs | 6 | buildCaregiverNotificationArgs yalnız buildersHelpers.test.ts:137 ve Sprint31.test.ts:41; medicineStore bakıcı çağrısını satır içi yapıyor. **Test:** buildersHelpers.test.ts:137-150 ve medicineStoreHelpersSprint31.test.ts:38-54 silinir (kısmi) |
| M339 | `stores/helpers/crud.ts` | Medicine |  | crud.ts:189 'export type { Medicine, ReminderTime }' re-export; bu yoldan import eden yok (types'tan alınıyor). **Test:** yok |
| M340 | `stores/helpers/crud.ts` | ReminderTime |  | ReminderTime aynı re-export (crud.ts:189); hiçbir dosya crud/medicineStoreHelpers'tan tip almıyor. **Test:** yok |
| M232 | `stores/helpers/crud.ts:29` | findMedicineOrNull | 7 | findMedicineOrNull yalnız testlerde (crudHelpers.test, Sprint30.test); medicineStore.ts import listesinde yok. **Test:** medicineStoreHelpersSprint30.test.ts:65-81 ve stores/helpers/crudHelpers.test.ts:133-148 ilgili testler silinir (kısmi) |
| M233 | `stores/helpers/crud.ts:73` | filterMedicinesByIds | 7 | filterMedicinesByIds yalnız testlerde; üretimde çağıran yok. **Test:** medicineStoreHelpersSprint26.test.ts:57-77 ve crudHelpers.test.ts:107-119 kısmi |
| M234 | `stores/helpers/crud.ts:110` | filterInactiveMedicines | 3 | filterInactiveMedicines yalnız testlerde; üretimde çağıran yok. **Test:** medicineStoreHelpersSprint29.test.ts:59-67 ve crudHelpers.test.ts:89-102 kısmi |
| M320 | `stores/medicineStore.ts` | useActiveMedicines |  | useActiveMedicines yalnız medicineStore.ts:2473 + selectors testi; üretimde import eden yok (store içi getter'lar ayrı). **Test:** __tests__/stores/medicineStoreSelectors.test.ts tamamen (yalnız bu iki hook'u test ediyor) |
| M321 | `stores/medicineStore.ts` | useTodayReminders |  | useTodayReminders yalnız medicineStore.ts:2486 + selectors testi; üretimde kullanan yok. **Test:** medicineStoreSelectors.test.ts tamamen |
| M322 | `stores/medicineStore.ts` | useLowStockMedicines |  | useLowStockMedicines src genelinde yalnız tanım (medicineStore.ts:2493); test de yok. |
| M323 | `stores/medicineStore.ts` | useAdherenceRate |  | useAdherenceRate yalnız tanım (medicineStore.ts:2502); kullanan/test yok. |
| M324 | `stores/medicineStore.ts` | useCurrentStreak |  | useCurrentStreak yalnız tanım (medicineStore.ts:2509); kullanan/test yok. |
| M325 | `stores/medicineStore.ts` | NotificationSelfHealResult |  | NotificationSelfHealResult dosya içinde kullanılıyor (medicineStore.ts:367); yalnız export gereksiz, dışarıdan import eden yok. |
| M326 | `stores/medicineStore.ts` | SettingsUpdateOptions |  | SettingsUpdateOptions medicineStore.ts:369'da dahili kullanılıyor; dışarıdan import yok, yalnız export kaldırılır. |
| M236 | `theme/a11y.ts:114` | meetsTouchTarget | 3 | meetsTouchTarget üretimde çağrılmıyor; bileşenler MIN_TOUCH_TARGET ve touchTargetHitSlop kullanıyor. **Test:** theme/a11y.test.ts kısmen |
| M237 | `theme/tokens.ts:31` | Spacing | 1 | Spacing tipi (tokens.ts:31) hiçbir yerde import edilmiyor; spacing sabiti kullanımda kalır, yalnız tip export'u. |
| M238 | `theme/tokens.ts:33` | typography | 17 | typography sabiti üretimde import edilmiyor (ThemedText/useAppFonts yalnız yorum); yalnız typographyFloor.test.ts kullanıyor. **Test:** typographyFloor.test.ts kısmen (tokens.typography testleri; layout testleri kalır) |
| M239 | `theme/tokens.ts:51` | TypographyKey | 1 | TypographyKey tipi yalnız tanım (tokens.ts:51). |
| M240 | `theme/tokens.ts:63` | Radius | 1 | Radius tipi yalnız tanım (tokens.ts:63); radius sabiti kullanımda kalır. |
| M241 | `theme/tokens.ts:89` | Elevation | 1 | Elevation tipi yalnız tanım (tokens.ts:89); elevation sabiti HeroCard vb. kullanıyor. |
| M242 | `types/addMedicine.types.ts:81` | FormValidationResult | 7 | FormValidationResult yalnız addMedicine.types.ts:81 tanım; referans yok. **Test:** yok |
| M243 | `types/addMedicine.types.ts:93` | FrequencyOption | 1 | FrequencyOption tipi referanssız; FREQUENCY_OPTIONS sabiti FrequencySelector.tsx:91'de kullanılıyor, o kalır. **Test:** yok |
| M374 | `types/index.ts` | PatientInfo.todaySummary |  | PatientInfo.todaySummary sadece types/index.ts:368; ne kod ne sunucu ne rules/JSON bu alanı yazıp okuyor. |
| M375 | `types/index.ts` | RootStackParamList.MedicineDetail |  | RootStackParamList.MedicineDetail: 'MedicineDetail' kelimesi types/index.ts:404 dışında hiçbir yerde yok (navigator kaydı, navigate çağrısı yok). |
| M376 | `types/index.ts` | RootStackParamList.returnScreen |  | BarcodeScanner parametresi returnScreen yalnız types/index.ts:422; hiçbir navigate/route.params kullanmıyor (mode kalır). |
| M244 | `types/index.ts:77` | FoodInteractionInfo | 9 | FoodInteractionInfo yalnız types/index.ts:77 tanımı; src/server/test hiçbir yerde başvuru yok (types/index paket modülü değil, tip silinir). |
| M245 | `types/index.ts:277` | DailySummary | 8 | DailySummary yalnız types/index.ts:277'de; başka dosya/test başvurusu yok. |
| M246 | `types/index.ts:514` | AIProvider | 1 | AIProvider yalnız types/index.ts:514 ve AIConfig içinde; AIConfig de kullanılmıyor; istemcide AI anahtarı yasak. |
| M247 | `types/index.ts:516` | AIConfig | 7 | AIConfig yalnız types/index.ts:516; hiçbir yerde import/kullanım yok. |
| M248 | `types/index.ts:536` | SearchSource | 6 | types/index.ts:536 kopyası; tüketenler SearchSource'u services/medicineSearchOrchestrator.ts:28'den alıyor (barcodeScanner/types.ts:2). |
| M249 | `types/index.ts:544` | HybridSearchResult | 8 | HybridSearchResult yalnız types/index.ts:544; başvuru yok. |
| M250 | `types/index.ts:554` | SearchProgress | 6 | types/index.ts:554 kopyası; gerçek SearchProgress services/medicineSearchOrchestrator.ts:43 ve services/index.ts:16'dan geliyor. |
| M251 | `types/index.ts:562` | TITCKMedicine | 8 | TITCKMedicine turkishMedicineService.ts:102'de yerel arayüz olarak ayrıca tanımlı; types/index.ts:562 kopyası hiç import edilmiyor. |
| M252 | `types/index.ts:605` | MedicineSearchQuery | 6 | MedicineSearchQuery yalnız types/index.ts:605; başvuru yok. |
| A253 | `utils/advancedSpeech.ts:341` | isCurrentlySpeaking | 3 | isCurrentlySpeaking üretimde çağrısız; eşleşmeler advancedSpeech.ts içindeki yerel isSpeaking değişkeni. **Test:** advancedSpeech.test.ts kısmen |
| A254 | `utils/advancedSpeech.ts:348` | getRemainingRepeats | 3 | getRemainingRepeats üretimde çağrısız; tekrar sayacı advancedSpeech içinde dahili işleniyor. **Test:** advancedSpeech.test.ts kısmen |
| M329 | `utils/alarmNavigation.ts` | buildAlarmNotificationId |  | alarmNavigation.ts:25 buildAlarmNotificationId re-export'unu yalnız alarmNavigation.test.ts:2 kullanıyor; üretim ids.ts getAlarmNotificationId'ı doğrudan alıyor. **Test:** alarmNavigation.test.ts:15-19 describe silinir (kısmi) |
| M330 | `utils/alarmNavigation.ts` | buildSnoozeNotificationId |  | alarmNavigation.ts:26 buildSnoozeNotificationId re-export'u yalnız testte; App.tsx:100 ve useAlarmController.ts:49 notifications/ids'ten alıyor. **Test:** alarmNavigation.test.ts:21-25 describe silinir (kısmi) |
| A257 | `utils/alarmSoundManager.ts:319` | setAlarmVolume | 9 | setAlarmVolume üretimde çağrısız; ses güvenliği native ensureSafeAlarmVolume ile yapılıyor (useAlarmController.ts:542). **Test:** alarmSoundManager.test.ts kısmen |
| A258 | `utils/alarmSoundManager.ts:373` | preloadAlarmSound | 12 | preloadAlarmSound çağrısız; ayrıca oluşturduğu Sound örneğini hiç saklamıyor/serbest bırakmıyor, yani işlevsiz. **Test:** alarmSoundManager.test.ts kısmen |
| M259 | `utils/idGenerator.ts:30` | isValidUUID | 6 | isValidUUID üretimde çağrılmıyor (generateId her yerde); yalnız iki test kullanıyor. **Test:** __tests__/medicineStore.test.ts kısmen (isValidUUID describe+import), utils/idGenerator.test.ts kısmen |
| M260 | `utils/logger.ts:147` | default | 1 | logger default export'u import eden yok; herkes createScopedLogger/adlandırılmış export kullanıyor (default import regex'i React ile sınandı). |
| A261 | `utils/miuiHelper.ts:10` | MIUI_CHECK_STORAGE_KEY | 1 | Anahtar yalnız shouldShowMIUIWarning ve markMIUIWarningShown'da (miuiHelper.ts:51,56); ikisi de ölü BatteryOptimizationCard zincirinde. **Test:** miuiHelper.test.ts kısmen (satır 33 yerel kopya ve ilgili describe) |
| A262 | `utils/miuiHelper.ts:11` | log | 1 | log yalnız markMIUIWarningShown içinde (miuiHelper.ts:65); o fonksiyon silinirse log da gereksiz. Zincirleme, diğer dosyalardaki log'lar farklı sembol. **Test:** yok |
| A263 | `utils/miuiHelper.ts:13` | MIUISettings | 5 | Arayüz yalnız ölü checkMIUISettings dönüş tipi; başka kullanım yok. **Test:** yok |
| A264 | `utils/miuiHelper.ts:47` | shouldShowMIUIWarning | 10 | shouldShowMIUIWarning üretimde okunmuyor; BatteryOptimizationCard hiçbir ekrana bağlı değil, yerine OEMShieldCard var (bundle-modules'ta kart yok). **Test:** miuiHelper.test.ts kısmen |
| A265 | `utils/miuiHelper.ts:61` | markMIUIWarningShown | 7 | Yalnız BatteryOptimizationCard.tsx:60 çağırıyor; kart hiçbir yerde render edilmiyor ve bundle'da yok. Kartla birlikte silinmeli. **Test:** miuiHelper.test.ts kısmen; BatteryOptimizationCard.test.tsx tümüyle (kartla) |
| A266 | `utils/miuiHelper.ts:72` | openMIUIAutoStartSettings | 27 | Kullananlar ölü BatteryOptimizationCard.tsx:48 ve notifications.ts:94 barrel re-export'u (barrel'dan import eden yok); OEM ayarı oemShieldEngine.ts:389 ile açılıyor. **Test:** BatteryOptimizationCard.test.tsx tümüyle (kartla) |
| A267 | `utils/miuiHelper.ts:103` | openMIUIBatterySettings | 14 | Yalnız ölü BatteryOptimizationCard.tsx:44,122 çağırıyor; kart bundle'da yok. **Test:** BatteryOptimizationCard.test.tsx tümüyle (kartla) |
| A268 | `utils/miuiHelper.ts:121` | getMIUIInstructions | 21 | Yalnız getOEMInstructions (miuiHelper.ts:191, ölü kart zinciri) ve barrel re-export'u (notifications.ts:94) kullanıyor; barrel'dan import eden yok. **Test:** miuiHelper.test.ts kısmen |
| A269 | `utils/miuiHelper.ts:146` | getDeviceManufacturer | 37 | Yalnız ölü BatteryOptimizationCard.tsx:31 çağırıyor. **Test:** BatteryOptimizationCard.test.tsx tümüyle (kartla) |
| A270 | `utils/miuiHelper.ts:187` | getOEMInstructions | 23 | Yalnız ölü BatteryOptimizationCard.tsx:36 çağırıyor; OEM rehberi artık oemShieldEngine/OEMShieldCard içinde. **Test:** BatteryOptimizationCard.test.tsx tümüyle (kartla) |
| A271 | `utils/miuiHelper.ts:215` | checkMIUISettings | 7 | checkMIUISettings sabit false döndüren yer tutucu, hiçbir yerde çağrılmıyor. **Test:** yok |
| A274 | `utils/notifications/behavior.ts:15` | _log | 1 | behavior.ts:15 _log tanımlanıyor ama dosyada hiç kullanılmıyor (own=1); createScopedLogger importu başka kullanım yoksa o da çıkar. **Test:** yok |
| A276 | `utils/notifications/config.ts:43` | ANDROID_TRIGGER_INTROSPECTION_LIMIT | 1 | config.ts:43 kopyası hiçbir yerde import edilmiyor; asıl sabit diagnostics.ts:27, barrel (notifications.ts:17) ve test oradan alıyor. **Test:** yok (test diagnostics modülünden import ediyor) |
| A280 | `utils/notifications/ids.ts:30` | getSnoozeNotificationId | 3 | Yalnız alarmNavigation.ts:19,26 takma ad re-export'u kullanıyor; takma ada üretimde import eden yok (controller 3 parametreli ids sürümünü alıyor). **Test:** notifications.ids.test.ts kısmen (2-parametreli describe); alarmNavigation.test.ts:3 takma ad importu çıkarılır |
| A281 | `utils/notifications/ids.ts:44` | buildAlarmNotificationId | 6 | ids.ts:44 nesne alan sürümü üretimde çağrısız; medicineStore.ts:93,1254 stores/helpers/builders.ts:128'deki aynı adlı farklı işlevi kullanıyor; notifications.ts:7 re-export'unun alıcısı yok. **Test:** notifications.ids.test.ts kısmen (3-parametreli describe); diğer testler builders sürümünü kullanıyor, dokunulmaz |
| A282 | `utils/notifications/nativeAlarm.ts:237` | getDirectBootAlarmCount | 10 | TS sarmalayıcı çağrısız (yalnız AlarmModule.kt:1109 yerel yöntemi); NativeModules ile doğrudan erişim de yok. Kotlin yöntemi yetim kalır. **Test:** directBootAlarm.test.ts kısmen |
| A284 | `utils/notifications/nativeAlarm.ts:314` | clearAllDirectBootAlarms | 10 | TS sarmalayıcı çağrısız; DirectBoot kaydı zaten cancelAllNativeAlarms ile temizleniyor (AlarmModule.kt:638, actions.ts:103). **Test:** yok |
| A285 | `utils/notifications/nativeAlarm.ts:326` | canUseFullScreenIntent | 10 | TS sarmalayıcı çağrısız; tam ekran izni oemShieldEngine.ts:133 üzerinden getOEMShieldInfo alanıyla okunuyor, Kotlin tarafı (AlarmReceiver.kt) etkilenmez. **Test:** yok |
| A286 | `utils/notifications/nativeAlarm.ts:338` | openFullScreenIntentSettings | 10 | nativeAlarm.ts sarmalayıcısı çağrısız; kullanılan aynı adlı sürüm permissions.ts:126 (usePermissionsController.ts:88) NativeModules'tan doğrudan çağırıyor. **Test:** yok |
| A287 | `utils/notifications/nativeAlarm.ts:362` | isAlarmServiceRunning | 10 | isAlarmServiceRunning üretimde çağrısız, yalnız test çağırıyor; Kotlin yöntemi (AlarmModule.kt:1231) yetim kalır. **Test:** nativeAlarmShield.test.ts kısmen |
| A288 | `utils/notifications/nativeAlarm.ts:374` | triggerTestAlarm | 10 | triggerTestAlarm üretimde çağrısız; test alarmı JS testAlarm.ts + AlarmDiagnosticCard ile yapılıyor. **Test:** nativeAlarmShield.test.ts kısmen |
| A289 | `utils/notifications/nativeAlarm.ts:386` | checkAllAlarmPermissions | 10 | checkAllAlarmPermissions üretimde çağrısız; izinler permissions.ts/oemShieldEngine.ts ile okunuyor. **Test:** nativeAlarmShield.test.ts kısmen |
| A290 | `utils/notifications/permissions.ts:19` | PowerManagerInfo | 4 | Tür yalnız ölü getPowerManagerInfo dönüşü ve barrel type re-export'unda (notifications.ts:41); alıcı yok. **Test:** yok |
| A291 | `utils/notifications/permissions.ts:38` | getPowerManagerInfo | 15 | permissions.ts:38 getPowerManagerInfo çağrısız; oemShieldEngine.ts:148 doğrudan notifee.getPowerManagerInfo çağırıyor (farklı işlev). Barrel notifications.ts:31 satırı da çıkar. **Test:** yok |
| A292 | `utils/notifications/permissions.ts:211` | openDndSettings | 10 | openDndSettings çağrısız (yalnız barrel notifications.ts:38); manifestte ACCESS_NOTIFICATION_POLICY yok, DND izni zaten işlevsiz. **Test:** yok |
| A294 | `utils/notifications/testAlarm.ts:46` | TestAlarmDuration | 1 | TestAlarmDuration türü testAlarm.ts:46 dışında hiçbir yerde kullanılmıyor; TEST_ALARM_DURATIONS kullanılıyor, o kalır. **Test:** yok |
| A296 | `utils/notifications/wake.ts:35` | wakeScreenOnly | 15 | wake.ts:35 wakeScreenOnly çağrısız (yalnız barrel notifications.ts:96); wakeAndOpenApp kullanılıyor (index.ts:165,491). Kotlin AlarmModule.kt:560 yöntemi yetim kalır. **Test:** notifications.wake.test.ts kısmen |
| M297 | `utils/outboxStore.ts:294` | getOutboxEntries | 4 | getOutboxEntries yalnız teşhis/test; üretimde çağıran yok (flusher getOutboxSize/diğerlerini kullanıyor). Not: outboxStore.test.ts'in çoğu bunu gözlem aracı yapıyor. **Test:** outboxStore.test.ts kısmen ama kapsamlı yeniden yazım gerekir (AsyncStorage'dan okuma) |
| A299 | `utils/persistentNotification.ts:23` | PERSISTENT_NOTIFICATION_TAG | 1 | persistentNotification.ts:23 sabit kullanılmıyor, eslint-disable ile susturulmuş. **Test:** yok |
| A300 | `utils/persistentNotification.ts:53` | PersistentNotificationData | 6 | Arayüz yalnız ölü handlePersistentNotificationAction içindeki tip dönüşümünde (satır 338); onunla birlikte gider. **Test:** yok |
| A301 | `utils/persistentNotification.ts:220` | dismissPersistentNotification | 12 | dismissPersistentNotification yalnız ölü handlePersistentNotificationAction çağırıyor; üretimde dismissAllPersistentNotifications ve App.tsx:811 kullanılıyor. **Test:** persistentNotification.test.ts kısmen |
| A302 | `utils/persistentNotification.ts:328` | handlePersistentNotificationAction | 40 | Hiç çağrılmıyor; kalıcı bildirim 'taken'/'snooze'/'stop' aksiyonları App.tsx:801,810,880'de işleniyor. **Test:** yok |
| M303 | `utils/reduceMotion.ts:45` | isReduceMotionEnabledSync | 4 | isReduceMotionEnabledSync üretimde çağrılmıyor; bileşenler hooks/useReduceMotion veya configureLayoutAnimation kullanıyor. Not: test dosyası bunu gözlem aracı yapıyor. **Test:** utils/reduceMotion.test.ts büyük kısmı yeniden yazılır |
| M304 | `utils/security.ts:515` | authenticateWithPin | 17 | authenticateWithPin tanım dışında referans yok (test dahil); useSecurityGate.ts:164 verifyPin'i doğrudan çağırıyor. **Test:** yok |
| M305 | `utils/security.ts:628` | performSecurityCheck | 33 | performSecurityCheck referanssız; açılış kilidi useSecurityGate.ts:140-141 (getLastActiveTime+shouldLockApp) ile yapılıyor, birebir kopya. **Test:** yok |
| M306 | `utils/security/pinCrypto.ts:14` | PIN_MIN_LENGTH | 1 | PIN_MIN_LENGTH yalnız pinCrypto.ts:63 isValidPin içinde; o fonksiyon üretimde kullanılmıyor (security.ts kendi isValidPin'ini kullanıyor). **Test:** security.pinCrypto.test.ts ilgili kısım |
| M307 | `utils/security/pinCrypto.ts:15` | PIN_MAX_LENGTH | 1 | PIN_MAX_LENGTH yalnız pinCrypto.ts:63 içinde, aynı ölü isValidPin için. **Test:** security.pinCrypto.test.ts ilgili kısım |
| M308 | `utils/security/pinCrypto.ts:61` | isValidPin | 5 | pinCrypto.isValidPin'i yalnız testler import ediyor (stress10kUsers:22, pinCrypto.test, securityAudit:18); üretim security.ts:416'daki zengin sürümü kullanıyor. **Test:** security.pinCrypto.test.ts (~15 ref), securityAudit.test.ts (5), stress10kUsers.test.ts (2) isValidPin kısımları silinir (kısmi) |
| A309 | `utils/speech.ts:128` | isSpeaking | 3 | speech.ts:128 isSpeaking hep false dönen taslak, çağrısız; advancedSpeech'teki isSpeaking ayrı yerel değişken. **Test:** speech.test.ts kısmen |
| A310 | `utils/speech.ts:133` | getAvailableVoices | 14 | speech.ts:133 kopyası çağrısız; TtsSettings advancedSpeech.getAvailableVoices'ı kullanıyor (useTtsSettingsController.ts:18). **Test:** speech.test.ts kısmen; advancedSpeech.test.ts dokunulmaz |
| M311 | `utils/syncDataValidator.ts:363` | validateSyncDataOrThrow | 9 | validateSyncDataOrThrow yalnız syncDataValidator.test.ts:172-187; medicineStore.ts:2267,2377 validateSyncData kullanıyor. **Test:** syncDataValidator.test.ts:172-188 describe silinir (kısmi) |
| M312 | `utils/syncQueue.ts:123` | resetSyncQueue | 6 | resetSyncQueue yalnız tanım (syncQueue.ts:123); test dahil çağıran yok, medicineStore yalnız getSyncQueue alıyor. |
| M313 | `utils/timeCalculator.ts:164` | getNextReminderTime | 18 | getNextReminderTime timeCalculator.ts:164 tanım dışında referanssız (test dahil); diğer timeCalculator fonksiyonları kullanılıyor. **Test:** yok |

## 1.4 Native, sunucu, betik ve bağımlılıklar

| Ad | Yer | Kanıt |
|---|---|---|
| AlarmModule.dismissAllNativeNotifications | `mobile/android/app/src/main/java/com/ilachatirlatici/AlarmModule.kt:993` | JS'te, testlerde ve mock'ta sıfır kullanım. docs/archive/v1.7.1 raporu bilinçli kaldırıldığını yazıyor (blanket cancelAll yedek alarm bildirimlerini de öldürür). Silmek davranışı değiştirmez, aksine yanlışlıkla çağrılma riskini kaldırır. Test değişikliği gerekmez. |
| AlarmModule.moveAppToBack | `mobile/android/app/src/main/java/com/ilachatirlatici/AlarmModule.kt:1043` | mobile ve repo genelinde yalnız tanım ile docs/archive/v1.7.1 tablosu ('❌ yok') var; JS, test ve mock'ta sıfır referans. Test değişikliği gerekmez. |
| AlarmModule.openOEMBatterySettings | `mobile/android/app/src/main/java/com/ilachatirlatici/AlarmModule.kt:874` | Üretim JS çağırmıyor: oemShieldEngine.ts:397 'battery' dalı requestIgnoreBatteryOptimizations kullanıyor; dinamik/string erişim yok. Tek referans src/__tests__/utils/oemShieldEngine.test.ts:9'daki jest.fn() mock satırı: dosya KISMEN değişir (yalnız o satır), test tamamen kalır. |
| MedicineWidgetProvider.WIDGET_SMALL/WIDGET_MEDIUM/WIDGET_LARGE | `mobile/android/app/src/main/java/com/ilachatirlatici/MedicineWidgetProvider.kt:38` | Yalnız tanım satırları var (38-40); Kotlin, JS, xml ve test'te başka kullanım yok. Boyut seçimi R.layout.widget_* ile yapılıyor (81-83). |
| AlarmActionReceiver.ACTION_DISMISS (sabit + when dalı + manifest action) | `mobile/android/app/src/main/java/com/ilachatirlatici/AlarmActionReceiver.kt:27` | Bu eylemi gönderen yer yok: AlarmReceiver.kt:303-317 yalnız TAKE_DOSE ve SNOOZE intent'i kuruyor; receiver exported=false. Dal (78-80) yalnız log yazıyor. Manifest AndroidManifest.xml:103'teki action satırı da gider. TAKE_DOSE/SNOOZE'a dokunulmamalı. |
| res/layout/activity_fullscreen_alarm.xml | `mobile/android/app/src/main/res/layout/activity_fullscreen_alarm.xml` | R.layout referansı yalnız widget_small/medium/large (MedicineWidgetProvider.kt:81-120); setContentView/inflate yok, manifestte ilgili Activity yok, id'leri (alarmTitle vb.) hiçbir yerde geçmiyor. Alarm ekranı RN tarafında. |
| server/functions/diagnose.js | `server/functions/diagnose.js` | Hiçbir yerden require/çağrı yok (index.js, package.json scripts, CI, firebase.json taramaları boş). Elle çalıştırılan hata ayıklama betiği: sabit projectId ile tüm users ve ilişki kayıtlarını (e-posta, token) konsola döküyor; ek olarak prod verisi için risk. Testi yok. |
| mobile/scripts/test_autocomplete.js, test_titck_parser.js, search_popular_in_excel.js | `mobile/scripts` | package.json, CI, husky ve dokümanlarda referans yok; sabit anahtar kelimelerle elle çalıştırılan keşif betikleri (jest testi değil). test_titck_parser ve search_popular xlsx'i kullanıyor ama xlsx başka betiklerce de gerekli. |
| react-native-chart-kit bağımlılığı (+ AdherenceLineChart.tsx) | `mobile/package.json:59` | Tek üretim kullanımı StatisticsScreen/components/AdherenceLineChart.tsx:7; bu bileşeni hiçbir dosya import etmiyor (StatisticsScreen.tsx 19-27 listesinde yok, bundle'da yok) ve native modülü yok. Test: src/__tests__/screens/StatisticsScreen.test.tsx:29-32'deki jest.mock('react-native-chart-kit') bloğu silinir (dosya kısmen değişir). AdherenceLineChart.tsx de silinmeli. |
| @fontsource/hanken-grotesk ve @fontsource/inter (devDependencies) | `mobile/package.json:86` | Kodda, babel/metro/jest, app.json, plugin ve scripts'te referans yok. Fontlar assets/fonts/*.woff2 olarak depoya kopyalanmış ve useAppFonts.ts:21-24'te require ediliyor (LICENSE_OFL.txt'te 'fontsource mirror' notu); paketler yalnız kopya kaynağı. Test etkilenmez. |
| mobile/assets/splash-icon.png | `mobile/assets/splash-icon.png` | app.json, eas.json, src, android ve dokümanlarda (arşiv hariç) başvuru yok. Not: app.json:11 splash.image './assets/splash.png' gösteriyor ve o dosya yok (kopuk bağlantı, Android splash res/drawable-*/splashscreen_logo.png ile çözülüyor). icon.png, adaptive-icon.png, favicon.png, alarm.mp3 app.json'da kullanılıyor, icon-source/ mipmap kaynak sanatı, fonts/ useAppFonts.ts'te. |

---

# 2. Sizin kararınız

## K1. Ana ekran A/B düzeni — öneri: sil

Hiçbir ekrana bağlı değil; seçmek için ayar da yok. Silinirse yukarıdaki 9 bağlı dosya da gider.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| U19 | `components/layouts/HomeScreenLayoutA.tsx` | (dosyanın tamamı) | 324 | Switcher kullanılmıyor; useUserProfile.layout kalıcı ama setLayout'u çağıran arayüz yok. Düzen A/B seçimi kopuk kalmış. **Test:** HomeScreenLayoutA.test.tsx tamamen; a11y.test.ts:211 ve eslint.config.mjs:149 girdileri |
| U20 | `components/layouts/HomeScreenLayoutB.tsx` | (dosyanın tamamı) | 253 | Yalnız ölü Switcher import ediyor; Layout A/B özelliğinin sade görünüm yarısı, bağlantı kopuk. **Test:** HomeScreenLayoutB.test.tsx tamamen |
| U21 | `components/layouts/HomeScreenLayoutSwitcher.tsx` | (dosyanın tamamı) | 157 | Hiçbir yerden import edilmiyor; HomeScreen kendi düzenini kullanıyor, profile.layout tercihi boşta. Özellik bağlanmalı mı silinmeli mi? |
| U10 | `components/common/LowStockCard.tsx` | (dosyanın tamamı) | 133 | Yalnız kullanılmayan A/B düzeni kullanıyor. Ana ekranda düşük stok sayısı StatsGrid ile zaten gösteriliyor (HomeScreen.tsx:340); eksik olan yalnız kapatılabilir kart. **Test:** HomeScreenLayoutB.test.tsx içindeki mock'lar |
| U24 | `components/settings/AdditionalFeaturesSection.tsx` | (dosyanın tamamı) | 111 | Yalnız AdditionalFeaturesSection.tsx:95-104 'Stok Uyarılarını Sıfırla' düğmesi useLowStockDismiss.reset (useLowStockDismiss.tsx:92) için tek arayüz çağıranı; canlı ekranda reset çağıran yok. **Test:** SettingsScreen.test.tsx:172 mock satırı |
| M84 | `hooks/useLowStockDismiss.tsx:38` | computeLowStockHash | 7 | computeLowStockHash üretimde çağrılmıyor; düşük stok uyarısı 'bir daha gösterme' özelliği (24 sa TTL) bağlanmamış, tüketici yok. **Test:** useLowStockDismiss.test.tsx:51-70 test ediyor |
| M85 | `hooks/useLowStockDismiss.tsx:121` | useLowStockDismiss | 7 | Provider App.tsx:85'te takılı ama useLowStockDismiss hook'unu çağıran ekran yok; LowStockCard dismiss'e bağlanmamış, yarım kalmış özellik. **Test:** useLowStockDismiss.test.tsx (hook testleri) |

## K2. Reklam (AdBanner + google-mobile-ads) — öneri: size bağlı

Reklam hiç gösterilmiyor ama native AdMob bağlı. Reklam planı yoksa ikisi birlikte silinmeli.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| U2 | `components/common/AdBanner.tsx` | (dosyanın tamamı) | 218 | InlineAdBanner yalnız ölü HomeScreenLayoutB.tsx ve common/index.ts'te geçiyor; üretimde reklam yüzeyi yok. Reklam özelliği yarım kalmış olabilir. **Test:** HomeScreenLayoutB.test.tsx içindeki InlineAdBanner mock'u |

## K3. Premium kartları — öneri: kalsın

Premium ekranı var, satın alma henüz bağlı değil; bağlanınca gerekebilir.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| U9 | `components/common/HeroCard.tsx` | (dosyanın tamamı) | 272 | Tek kullanan PremiumCard.tsx:16 ve o da hiçbir ekranda kullanılmıyor. Premium ekranı/IAP bağlanmamış, planlı özellik olabilir. **Test:** __tests__/components/common/HeroCard.test.tsx (silinirse tamamen) |
| U28 | `components/settings/PremiumCard.tsx` | (dosyanın tamamı) | 75 | Yalnız barrel'de; SettingsScreen kullanmıyor. Premium ekranı var ama IAP bağlı değil, planlı premium girişi olabilir. **Test:** SettingsScreen.test.tsx:155 mock satırı |

## K4. AI reçete tarama hattı — öneri: kalsın

KVKK maskeleme ve ilaç doğrulama içeriyor; hiçbir ekrana bağlı değil. Plan yoksa silinebilir.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| S43 | `services/aiScanRateLimiter.ts` | (dosyanın tamamı) | 142 | aiScanRateLimiter yalnız smartPrescriptionScanner'dan çağrılıyor, o da bundle'da yok; günlük 5 tarama/Premium kotası, yarım kalmış premium/AI reçete özelliği. **Test:** silinirse aiScanRateLimiter.test.ts tamamen; smartPrescriptionScanner.test.ts de gider |
| S45 | `services/prescriptionPreprocessService.ts` | (dosyanın tamamı) | 188 | prescriptionPreprocessService (KVKK/PII maskeleme) yalnız smartPrescriptionScanner'dan import ediliyor, bundle'da yok; reçete gizliliği işlevi, hiç bağlanmamış. **Test:** silinirse prescriptionPreprocessService.test.ts tamamen |
| S46 | `services/prescriptionSafetyMatcher.ts` | (dosyanın tamamı) | 221 | Yalnız smartPrescriptionScanner.ts içe aktarıyor, o da üretimde hiçbir yerden çağrılmıyor ve bundle'da yok; reçete okuma/TİTCK halüsinasyon doğrulama hattı bağlanmamış (reçete güvenliği). **Test:** Silinirse prescriptionSafetyMatcher.test.ts ve smartPrescriptionScanner.test.ts tamamen silinir. |
| S47 | `services/smartPrescriptionScanner.ts` | (dosyanın tamamı) | 180 | smartPrescriptionScanner hiçbir ekran/hook'tan import edilmiyor, bundle'da yok; CHANGELOG:571 'hibrit AI reçete okuma' olarak yayımlanmış sanıyor, kopuk bağlantı olabilir. **Test:** silinirse smartPrescriptionScanner.test.ts tamamen |

## K5. Sesli komut — öneri: sil

Ses tanıma kütüphanesi yok, mikrofon izni bilerek kaldırılmış.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| A314 | `utils/voiceRecognition.ts:10` | ParsedVoiceResult | 6 | Sesli komut ayrıştırıcısının dönüş tipi; modül bundle'da yok, STT kütüphanesi yok, RECORD_AUDIO bilerek kaldırıldı: yarım kalmış sesli komut özelliği. **Test:** voiceRecognition.test.ts tümüyle (silinirse) |
| A315 | `utils/voiceRecognition.ts:17` | TAKE_KEYWORDS | 17 | Sesli komut ayrıştırıcısının anahtar kelimeleri; özellik yarım kalmış (STT yok, manifest izni kaldırılmış). **Test:** voiceRecognition.test.ts tümüyle (silinirse) |
| A316 | `utils/voiceRecognition.ts:35` | SNOOZE_KEYWORDS | 14 | Sesli komut ertele anahtar kelimeleri; özellik yarım kalmış, ayrıştırıcı bundle'da yok. **Test:** voiceRecognition.test.ts tümüyle (silinirse) |
| A317 | `utils/voiceRecognition.ts:50` | SKIP_KEYWORDS | 15 | Sesli komut atla anahtar kelimeleri; özellik yarım kalmış, ayrıştırıcı bundle'da yok. **Test:** voiceRecognition.test.ts tümüyle (silinirse) |
| A318 | `utils/voiceRecognition.ts:69` | parseVoiceCommand | 49 | parseVoiceCommand üretimde çağrısız (modül bundle'da yok); useAlarmController'da handleVoiceCommand var ama hiçbir ekran bağlamıyor: yarım kalmış sesli komut. **Test:** voiceRecognition.test.ts tümüyle (silinirse) |
| M366 | `screens/AlarmScreen/components/AlarmActionButtons.tsx:208` | stil: voiceButton |  | AlarmActionButtons voiceButton stili kullanılmıyor; useAlarmController voice state/handler'ı var ama alarm ekranında sesli komut düğmesi/modalı yok: kopuk özellik. |
| M367 | `screens/AlarmScreen/components/AlarmActionButtons.tsx:221` | stil: voiceButtonText |  | voiceButtonText aynı yarım kalmış alarm sesli komut düğmesinin parçası (SeniorHomeView'in kendi stili ayrı). |

## K6. Bakıcıya yerel bildirim — öneri: kalsın, incelensin

Bildirimi dinleyen kod var, gönderen çağrı yok. Silmek yerine bağlanması gerekiyor olabilir.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| A170 | `services/caregiverNotification.ts:25` | CaregiverNotificationType | 1 | Tür yalnız notifyCaregiverLocally parametresinde; fonksiyonun üretimde çağıranı yok (A174 ile birlikte karar verilmeli). **Test:** yok |
| A171 | `services/caregiverNotification.ts:27` | CAREGIVER_LOCAL_CHANNEL_ID | 1 | Kanal kimliği yalnız yerel bakıcı bildirimi akışında; akışın tetikleyicisi yok (A174 ile birlikte karar). **Test:** yok |
| A172 | `services/caregiverNotification.ts:31` | channelCreated | 1 | Dosya içi önbellek bayrağı, yalnız createCaregiverLocalChannel kullanıyor; A173/A174 kaderine bağlı. **Test:** yok |
| A173 | `services/caregiverNotification.ts:37` | createCaregiverLocalChannel | 15 | Yalnız notifyCaregiverLocally (caregiverNotification.ts:69) çağırıyor; o da üretimde çağrılmıyor. **Test:** yok |
| A174 | `services/caregiverNotification.ts:57` | notifyCaregiverLocally | 73 | Üretimde çağıran yok (caregiverEventHandler.ts:23 yalnız yorum). 'Hasta Aldı' aksiyonlu bildirimi yalnız bu üretiyor; index.ts:707 ve CaregiverEventBridge o aksiyonu dinliyor: kopuk bağlantı. **Test:** caregiverNotification.test.ts tümüyle (silinirse); sabitler caregiverEventHandler.test.ts'de kullanılıyor, kalmalı |
| A175 | `services/caregiverNotification.ts:134` | cancelCaregiverLocalNotification | 10 | Hiçbir çağıran yok; yerel bakıcı bildirimi akışının parçası, A174 ile birlikte karar verilmeli. **Test:** yok |
| M334 | `services/caregiverNotificationService.ts` | setCaregiverNotificationsEnabled |  | Bakıcı bildirimi aç/kapa ayarı: okuyan var (367,433) ama yazan çağrı ve arayüz anahtarı yok; kullanıcı kapatamıyor, kopuk ayar olabilir. **Test:** yok |

## K7. İsimle ilaç arama ve TİTCK önbelleği — öneri: sil

Hiçbir ekran çağırmıyor; canlı arama başka yoldan çalışıyor.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| S204 | `services/medicineSearchOrchestrator.ts:194` | searchByName | 77 | Adla hibrit arama (Firebase+TİTCK+ilacabak) hiçbir ekrana bağlı değil, yalnız kullanılmayan services/index.ts barrel'ında; yarım kalmış arama özelliği olabilir. Silinirse searchIlacabakByName test-only kalır. **Test:** yok |
| S218 | `services/turkishMedicineService.ts:180` | updateTITCKCache | 10 | Üretimde çağıran yok; TİTCK cache'i uzaktan yenileyen akış hiç bağlanmamış (yalnız gömülü titck_medicines.json okunuyor). Yarım kalmış senkron özelliği olabilir. **Test:** Silinirse turkishMedicineService.test.ts 'updateTITCKCache' bloğu (satır 173~) silinir. |
| S221 | `services/turkishMedicineService.ts:340` | searchIlacabakByName | 37 | Yalnız orkestratör searchByName içinde çağrılıyor ve searchByName'i hiçbir ekran/hook çağırmıyor (yalnız services/index.ts barrel); isimle arama kopuk kalmış olabilir, ilacabak scraping kararı kullanıcıda. **Test:** Silinirse turkishMedicineService.test.ts ilgili blok kısmen. |
| S201 | `services/globalMedicineService.ts:236` | getPopularMedicines | 24 | Çağıran yok ama okuma kuralı açık; searchCount hiç artırılmıyor, popüler ilaçlar özelliği yarım kalmış olabilir. **Test:** Test yok. |

## K8. Kullanılmayan Google giriş ayarı — öneri: sil

Giriş AuthContext.tsx:24 üzerinden çalışıyor.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| S149 | `services/authService.ts:73` | WEB_CLIENT_ID_FROM_APP_CONFIG | 3 | AuthContext.tsx:24-28 GoogleSignin.configure'ı sabit varsayılanla kendisi çağırıyor; app.json'dan okuyan düzeltilmiş çözücü bağlanmamış, kopuk bağlantı olabilir. **Test:** yok; googleSignIn.test.ts authService.ts'i yalnız kaynak metin olarak tarar, kalır |
| S150 | `services/authService.ts:77` | resolveWebClientId | 12 | resolveWebClientId yalnız configureGoogleSignIn/GOOGLE_CLIENT_ID içinde; AuthContext bunu çağırmıyor, kendi sabit client ID'sini kullanıyor. Bağlanmalı mı, silinmeli mi? **Test:** yok |
| S151 | `services/authService.ts:91` | isGoogleConfigured | 1 | isGoogleConfigured yalnız configureGoogleSignIn koruması; S152 kararına bağlı (AuthContext kendi configure'ını yapıyor). **Test:** yok |
| S152 | `services/authService.ts:93` | configureGoogleSignIn | 9 | configureGoogleSignIn yalnız ölü signInWithGoogleNative içinde çağrılıyor; AuthContext.tsx:24 yerine bunun kullanılması gerekiyor olabilir (offlineAccess, app.json id). **Test:** yok |

## K9. Alarm teşhisi ve ses seviyesi — öneri: kalsın

Alarmın duyulup duyulmayacağını kontrol eden işlevler; bağlanmaları daha doğru olabilir.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| A277 | `utils/notifications/diagnostics.ts:75` | NotificationDiagnosticsSnapshot | 22 | getNotificationDiagnostics'in dönüş tipi (diagnostics.ts:517); o işlev üretimde çağrısız, A279 ile birlikte karar verilmeli. **Test:** yok |
| A279 | `utils/notifications/diagnostics.ts:514` | getNotificationDiagnostics | 50 | Üretimde çağıran yok (yalnız barrel re-export, notifications.ts:19); teşhis anlık görüntüsü AlarmDiagnosticCard'a bağlanmamış olabilir. **Test:** notifications.diagnostics.test.ts kısmen |
| A283 | `utils/notifications/nativeAlarm.ts:249` | getAlarmStreamVolume | 10 | Alarm akışı ses seviyesi/sessiz teşhisi (AlarmModule.kt:1123) hiçbir UI'ya bağlanmamış; sessiz alarm uyarısı için kopuk bağlantı olabilir, klinik güvenlik. **Test:** directBootAlarm.test.ts kısmen |
| A255 | `utils/advancedSpeech.ts:355` | repeatLastMessage | 22 | Manuel 'tekrar dinle' için yazılmış (advancedSpeech.ts:355) ama hiçbir ekranda düğmesi yok; yarım kalmış erişilebilirlik özelliği olabilir. **Test:** yok |
| A256 | `utils/alarmSoundManager.ts:315` | isAlarmPlaying | 3 | isAlarmPlaying yalnız testte kullanılıyor ama resourceCleanupAudit.test.ts:81-92 ses kaynağı sızıntısını bununla doğruluyor; silinirse bu denetim zayıflar. **Test:** alarmSoundManager.test.ts kısmen; resourceCleanupAudit.test.ts:9,81-92 durumu bu fonksiyonla doğruluyor, başka yolla yeniden yazılmalı |
| M377 | `utils/notifications/nativeAlarm.ts` | AlarmPermissionsStatus.areNotificationsEnabled |  | areNotificationsEnabled alanını okuyan yok; checkAllAlarmPermissions'ın üretimde tüketicisi yok, bildirim kapalıysa uyarı özelliği yarım kalmış olabilir. **Test:** nativeAlarmShield.test.ts:101 mock'unda geçer |
| M378 | `utils/notifications/nativeAlarm.ts` | StreamVolumeInfo.isMuted |  | isMuted alanını okuyan yok; getAlarmStreamVolume'un üretim çağıranı yok, sessizdeki alarm uyarısı kopuk olabilir (klinik güvenlik). **Test:** directBootAlarm.test.ts:66 mock'unda geçer |

## K10. Doğrulama ve güvenlik kuralları — öneri: kalsın, incelensin

Kural yazılmış ama uygulanmıyor (ör. biyometrik için önce PIN).

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| M118 | `screens/SecurityScreen/helpers.ts:60` | BiometricRequirementResult | 4 | checkBiometricRequirement'ın dönüş tipi; biyometrik için PIN zorunluluğu kuralı üretimde uygulanmıyor, kopuk güvenlik kuralı olabilir. **Test:** yok |
| M119 | `screens/SecurityScreen/helpers.ts:69` | checkBiometricRequirement | 16 | 'Biyometrik açılmadan önce PIN şart' kuralı yalnız testte; useSecurityController.ts:122-137 bu kuralı uygulamıyor, kimlik doğrulama kararı. **Test:** karar silme yönündeyse SecurityScreen.helpers.test.ts:96-114 silinir |
| M88 | `hooks/useMedicineHelpers.ts:124` | isValidDosageFormat | 7 | isValidDosageFormat kaydetme yolunda kullanılmıyor; doz doğrulaması kopuk kalmış olabilir (rakamsız doz kabul edilebilir). **Test:** useMedicineHelpers.extended.test.ts kısmen (silinirse) |
| M89 | `hooks/useMedicineHelpers.ts:135` | isValidReminderTimes | 4 | isValidReminderTimes üretimde çağrılmıyor; persistence yalnız isValidClockTime ile filtreliyor, boş/hatalı saat dizisi engeli kopuk olabilir (alarm güvenliği). **Test:** useMedicineHelpers.extended.test.ts kısmen (silinirse) |
| M235 | `theme/a11y.ts:81` | clampFontSize | 4 | clampFontSize yazı taban/NaN koruması için yazılmış ama üretimde çağrılmıyor; erişilebilirlik bağlantısı kopuk olabilir. **Test:** theme/a11y.test.ts kısmen (silinirse) |

## K11. Clinical tasarım bileşenleri — öneri: kalsın

Yol haritasında yeni arayüzler için planlı.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| U5 | `components/common/ClinicalButton.tsx` | (dosyanın tamamı) | 253 | docs/YENI-OZELLIKLER-VE-GELISTIRME-YOL-HARITASI.md:103 yeni arayüzlerde ClinicalButton kullanılacak diyor; bileşen planlı tasarım sistemi parçası, henüz bağlanmamış. **Test:** ClinicalClarityComponents.test.tsx kısmen (ClinicalButton bölümü); theme/typographyFloor.test.ts:22 listesinden satır çıkar; index.ts satırları |
| U6 | `components/common/ClinicalCard.tsx` | (dosyanın tamamı) | 96 | ClinicalButton ile aynı Clinical Clarity tasarım sistemi (common/index.ts:16-17, ClinicalClarityComponents.test.tsx:39); yol haritasındaki planlı bileşen ailesinin parçası, ayrı karar verilmemeli. **Test:** ClinicalClarityComponents.test.tsx kısmen (ClinicalCard); ikisi de silinirse dosya tamamen silinir |

## K12. Tekil kalanlar — öneri: kalsın

Barkod bölümü ve nöbetçi eczane alanı; yarım kalmış özellik parçaları.

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| U1 | `components/addMedicine/BarcodeSection.tsx` | (dosyanın tamamı) | 80 | Yalnız addMedicine/index.ts:8 barrel'i ihraç ediyor; forma bağlı değil. 'BarcodeScanner' girişi yalnız useMedicinePersistence.ts:217,224'te. |
| M373 | `services/pharmacyService.ts` | DutyPharmacy.isOnDuty |  | DutyPharmacy.isOnDuty hiçbir yerde okunmuyor/yazılmıyor; servis bilerek boş (uydurma veri kaldırılmış), doğrulanmış nöbetçi eczane kaynağı bekleyen özellik. |

## K13. Native ve sunucu — öneri: kalsın

| Ad | Yer | Kanıt |
|---|---|---|
| Hacim tuşu alarm susturma zinciri (setAlarmHardwareHandlingEnabled, isAlarmHardwareHandlingEnabled, emitHardwareButtonAction, MainActivity.dispatchKeyEvent) | `mobile/android/app/src/main/java/com/ilachatirlatici/AlarmModule.kt:336` | JS hiçbir yerde setAlarmHardwareHandlingEnabled çağırmıyor ve 'AlarmHardwareButton' olayını dinlemiyor (rg: src/App/index'te 0 sonuç). Bayrak hep false, dolayısıyla MainActivity.kt:346 her zaman false döner ve ses tuşuyla sustur/ertele hiç çalışmaz. Yarım kalmış özellik: ya JS bağlantısı tamamlanmalı ya tüm zincir silinmeli, kullanıcı karar versin. |
| Cloud Function geminiSearch | `server/functions/index.js:128` | Mobil istemcide hiç çağrılmıyor (aiMedicineService.ts:63 yalnız geminiGenerate). Fakat dağıtılmış (onCall) ve eski sürümlerin çağırması mümkün; ayrıca ölü sayılan gemini-pro modelini kullanıyor, aiGuard'daki ortak kota/arama sınırları ve MAX_SEARCH_PROMPT_CHARS ona bağlı. Yayındaki eski APK'lara bağlı, kullanıcı karar versin. |
| server/src (Express + composio.service.ts, routes/reminders.ts, server.ts, server.test.ts) ve composio-core bağımlılığı | `server/src/server.ts` | Mobil istemci /api/reminders veya Composio'yu hiç çağırmıyor, firebase.json yalnız server/functions'ı yayınlıyor; yalnız kendi server.test.ts testi ve CI lint/test'i var. E-posta hatırlatma özelliği yarım kalmış olabilir, kullanıcı karar versin (silinirse server/package.json bağımlılıkları ve ci.yml server işi de etkilenir). |
| mobile/plugins/withAlarmActivity.js ve withBootReceiver.js | `mobile/app.json:86` | Yalnız app.json:86-87 çağırıyor; android/ elle yazılmış ve depoda, prebuild çalıştırılmıyor (e2e.yml:70, CLAUDE.md #13), yani şu an fiilen çalışmıyorlar. Ama prebuild yapılırsa withBootReceiver elle yazılan BootReceiver/BootTaskService.kt'yi ESKİ sürümle ezer: ya silinmeli ya güncel tutulmalı, kullanıcı karar versin. |
| react-native-google-mobile-ads bağımlılığı (+ AdBanner/InlineAdBanner, app.json plugin, build.gradle AdMob kontrolü, manifest APPLICATION_ID) | `mobile/package.json:63` | Metro paketinde yok: InlineAdBanner yalnız HomeScreenLayoutB'den, o da hiçbir yerden import edilmeyen HomeScreenLayoutSwitcher'dan geliyor, yani reklam hiç gösterilmiyor. Ama native tarafta bağlı: app.json:79, build.gradle:8-13 (geçersiz appId'de build kırar), manifest:58, expoConfigSingleSource.test.ts:54. Reklam/premium kararına bağlı yarım özellik, kullanıcı karar versin. |

---

# 3. Dokunma

| No | Yer | Ad | Satır | Kanıt |
|---|---|---|---|---|
| S216 | `services/turkishMedicineService.ts:99` | TITCK_CACHE_TIMESTAMP_KEY | 1 | turkishMedicineService.ts:183 ve :196 içinde kullanılıyor; ömrü updateTITCKCache/isTITCKCacheValid kararına bağlı. |
| S217 | `services/turkishMedicineService.ts:100` | CACHE_EXPIRY_DAYS | 1 | isTITCKCacheValid içinde kullanılıyor (turkishMedicineService.ts:200); ömrü S219 kararına bağlı. |
| S222 | `services/turkishMedicineService.ts:381` | parseIlacabakResults | 32 | searchIlacabakByName içinde çağrılıyor (turkishMedicineService.ts:363); ömrü S221 kararına bağlı. |
| A169 | `services/caregiverNotification.ts:23` | log | 1 | caregiverNotification.ts: log, dosya içinde 5 yerde kullanılıyor (log.error/info/warn); diğer eşleşmeler başka dosyaların kendi log'u. **Test:** yok |
| A272 | `utils/notifications/alarmDedup.ts:211` | __resetAlarmDedupForTests | 4 | Test yardımcısı: alarmDedup.test.ts ve useAlarmNavigation.test.ts testler arası durumu bununla sıfırlıyor; silmek testleri bozar. **Test:** yok |
| A273 | `utils/notifications/alarmDedup.ts:217` | __getAlarmDedupKeysForTests | 3 | Test yardımcısı: alarmDedup.test.ts anahtarları bununla doğruluyor. **Test:** yok |
| A275 | `utils/notifications/channels.ts:80` | FCM_DEFAULT_CHANNEL_ID | 1 | notifications.channelIds.test.ts:21-45 bu sabiti strings.xml/AndroidManifest FCM varsayılan kanal kimliğiyle eşitlik bekçisi olarak kullanıyor (manifest:62). **Test:** yok |
| A278 | `utils/notifications/diagnostics.ts:263` | extractNotificationId | 6 | diagnostics.ts:524 getNotificationDiagnostics içinde kullanılıyor (dosya içi yardımcı). **Test:** yok |
| A293 | `utils/notifications/rescheduleCoalescer.ts:107` | __resetRescheduleCoalescerForTests | 7 | Test yardımcısı: medicineStore.test/advanced/restore ve rescheduleCoalescer.test.ts testler arası zamanlayıcıyı bununla sıfırlıyor. **Test:** yok |
| A295 | `utils/notifications/testAlarm.ts:425` | __resetTestAlarmStateForTests | 8 | testAlarm.test.ts durumu bu yardımcıyla sıfırlıyor (test seam'i). **Test:** yok |
| M353 | `components/settings/styles.ts:11` | stil: container |  | SettingsScreen.tsx:142 styles.container kullanıyor (createSettingsStyles). |
| M354 | `components/settings/styles.ts:15` | stil: scrollView |  | SettingsScreen.tsx:162 style={styles.scrollView}. |
| M332 | `services/caregiverNotificationService.ts` | unsubscribeFromLegacyTopics |  | caregiverNotificationService.ts:126 setupCaregiverNotifications içinde çağrılıyor (eski topic temizliği); yalnız export gereksiz. |
| M335 | `services/caregiverNotificationService.ts` | isCaregiverNotificationsEnabled |  | caregiverNotificationService.ts:367 ve :433 içinde kullanılıyor (gönderim kapısı). |
| M336 | `services/caregiverNotificationService.ts` | formatCaregiverNotification |  | caregiverNotificationService.ts:372 sendCaregiverNotification içinde kullanılıyor; caregiverNotificationFormat.test.ts de test ediyor. |
| M337 | `services/caregiverNotificationService.ts` | sendCaregiverNotification |  | caregiverNotificationService.ts:525 notifyCaregiversAboutMedicineStatus içinde çağrılıyor; bu fonksiyon medicineStore.ts'ten dinamik import ediliyor. |
| M338 | `services/caregiverNotificationService.ts` | CaregiverNotificationData |  | CaregiverNotificationData tipi aynı dosyada :285,:360 kullanılıyor; test de import ediyor. |
| M379 | `utils/notifications/nativeAlarm.ts` | VolumeAdjustmentResult.previousVolume |  | Kotlin AlarmModule.kt:1165'in döndürdüğü köprü sözleşmesi alanı; directBootAlarm.test.ts:92,109 mock'luyor, silmek köprü tipini bozar. |
| M380 | `utils/notifications/nativeAlarm.ts` | VolumeAdjustmentResult.wasAdjusted |  | AlarmModule.kt:1175,1179 döndürüyor; directBootAlarm.test.ts:95,112,120 test ediyor; ensureSafeAlarmVolume köprü tipi. |
| M61 | `config/version.ts:16` | ANDROID_VERSION_CODE | 1 | hooks/useAppVersion.ts:13,56,78,101 import ediyor; scripts/sync-version.js:37 regex ile okuyor; versionConsistency testi. |
| M62 | `config/version.ts:18` | IOS_BUILD_NUMBER | 1 | hooks/useAppVersion.ts:13,57 kullanıyor; scripts/sync-version.js:38 regex ile okuyor. |
| M351 | `components/barcodeScanner/styles.ts:104` | stil: backButton |  | BarcodeScannerScreen.tsx:100 scannerStyles.backButton kullanıyor (knip yanlış pozitif). |
| M352 | `components/barcodeScanner/styles.ts:115` | stil: backButtonText |  | BarcodeScannerScreen.tsx:101 scannerStyles.backButtonText kullanıyor. |
| M298 | `utils/outboxStore.ts:318` | __resetOutboxCacheForTests | 5 | Test izolasyon kancası: outboxStore.test.ts:32,49 ve medicineStore.sessionBoundary.test.ts:58 beforeEach'te çağırıyor. |
| M319 | `utils/wheelSound.ts:10` | resetWheelSoundThrottle | 3 | Test izolasyon kancası: wheelSound.test.ts:16,53 beforeEach/assert'te kullanıyor; silmek testi bozar, üretimi etkilemez. |

| Ad | Yer | Kanıt |
|---|---|---|
| res/drawable-*/splashscreen_logo.png, ic_launcher_background.xml, dot_*.xml, rn_edit_text_material.xml, ic_launcher_round, raw/sound_*.wav, raw/alarm.mp3, raw/wheel_tick.wav, raw/assets_fonts_*.woff2, xml/* | `mobile/android/app/src/main/res` | Hepsi dolaylı kullanımda: ic_launcher_background styles.xml:9 windowBackground ve splashscreen_logo'yu çağırıyor; dot_* widget_medium.xml:38,74,110; rn_edit_text_material styles.xml:4; roundIcon manifest:57; melodi wav'ları alarmSoundManager.ts:27-87 ve AlarmAudioService.resolveRawSoundId (getIdentifier, dinamik ad) ile aranıyor; alarm.mp3 AlarmAudioService.kt:276 ve app.json:75; wheel_tick WheelSoundModule.kt:64; woff2 raw dosyaları res/raw/keep.xml'de korunuyor; xml/* manifestte. Bunların 'başvurusuz' görünmesi statik aramanın yanılgısı. |
| AlarmCheckWorker sınıfı | `mobile/android/app/src/main/java/com/ilachatirlatici/AlarmCheckWorker.kt:25` | MainApplication.kt:192 AlarmCheckWorker.WORK_NAME ile eski kurulumlardaki kuyruğa alınmış periyodik işi iptal ediyor. Sınıf silinirse WorkManager veritabanında kalmış iş sınıfı bulamayıp hata verir. doWork gövdesi fiilen ölü ama sınıfın kalması gerekiyor (dosya başındaki yorum aynısını söylüyor). |
| Diğer @ReactMethod'lar (getInitialAlarm, scheduleNativeAlarm*, cancel*, wake*, volume/OEM/izin yöntemleri, setScreenSecure, clearLockScreenFlags, playTick, widget yöntemleri, addListener/removeListeners) | `mobile/android/app/src/main/java/com/ilachatirlatici/AlarmModule.kt` | Yukarıdaki 4 yöntem ve ses tuşu zinciri dışındaki hepsi üretim JS'inde çağrılıyor, örnekler: clearLockScreenFlags useAlarmController.ts:333, setScreenSecure screenSecurity.ts:29, openOEMPopupSettings oemShieldEngine.ts:403 ve permissions.ts:131, isDeviceLocked useLockScreenConcealment.ts:16, clearInitialAlarm App.tsx:1073, wakeAndOpenApp index.ts:30. addListener/removeListeners NativeEventEmitter için zorunlu. |
| Manifest bileşenleri (BootTaskService, AlarmAudioService, AlarmReceiver, AlarmActionReceiver, BootReceiver, WidgetTakenReceiver, MedicineWidgetProvider) | `mobile/android/app/src/main/AndroidManifest.xml` | Hepsi tetikleniyor: BootReceiver→BootTaskService (BootReceiver.kt:39), AlarmReceiver→AlarmAudioService.start (AlarmReceiver.kt:141), AlarmActionReceiver TAKE_DOSE/SNOOZE AlarmReceiver.kt:303-317, widget receiver'ları widget PendingIntent'leri ve sistem yayınları ile. Tek ölü parça ACTION_DISMISS satırı. |
| geminiGenerate, deleteMyAccount, createCaregiverInvite, redeemCaregiverInvite, migrateCaregiverRelationshipIds, onMedicineLogCreated, onRemoteReminderCreated, onEmergencyAlertCreated, onCaregiverAlertCreated | `server/functions/index.js` | Callable'lar istemcide: aiMedicineService.ts:61, accountDeletionService.ts:68, caregiverService.ts:161/271/1613 (callFunction), AuthContext.tsx:101; diğerleri Firestore onDocumentCreated tetikleyicileri. Modül içi yardımcılar ve export'lar (aiGuard, inviteService, notify, relationshipMigration) hep kullanılıyor, ölü yardımcı çıkmadı; test-only gibi görünen export'lar mobile/src/__tests__/server testlerinde kullanılıyor ve kendi modüllerinde de kullanımda. |
| Diğer scriptler: sync-version, verify-husky, assertJestRan, importTITCK, generateTITCKData, smoke-test.sh, trigger-boot.sh, seed-smoke-medicine.*, env.sh; kökte scripts/ask_qwen.ps1 ve generate_wheel_tick.js | `mobile/scripts` | package.json:22,28 (verify:husky, sync-version, prepare), ci.yml:232 (assertJestRan), docs/smoke-test.md:10-11 (smoke-test, trigger-boot), seed-smoke→env.sh, importTITCK/generateTITCKData titck_medicines.json veri hattı (turkishMedicineService.ts:149 üretim verisi), AGENTS.md:18 ask_qwen, generate_wheel_tick wheel_tick.wav üreticisi. |
| @react-native/babel-preset (devDependency) | `mobile/package.json:90` | Doğrudan import yok ama node_modules/@react-native/metro-babel-transformer@0.83.1 bu sürümü (0.83.1) bağımlılık olarak istiyor ve @react-native/metro-config devDep'iyle birlikte metro dönüşümünde kullanılıyor; babel-preset-expo kendi iç 0.81.5'ini taşıyor. Kaldırmak hoisting/sürüm eşleşmesini değiştirir, kazanç küçük. |
| lint-staged ve xlsx (devDependencies) | `mobile/package.json:105` | lint-staged: mobile/.husky/pre-commit:90 'cd mobile && npx lint-staged' ve package.json:111 yapılandırması. xlsx: scripts/importTITCK.js:23, generateTITCKData.js:7 (TİTCK veri hattı), test_titck_parser/search_popular betikleri. |

---

# 4. Yol üstünde bulunan olası hatalar

Temizlik kapsamında değil; ayrı iş olarak ele alınmalı. 2026-12-22'de incelendi; ses tuşu dışındaki dört hata 2026-12-23'te düzeltildi ([arşiv kaydı](../archive/v2.5.1_2026-12-23_00-15_sos-bakici-skt-katalog-duzeltmeleri.md)). Aşağıdaki satır numaraları düzeltme öncesine aittir. Hepsi temizlikten önce de vardı.

**İlk listedeki üç madde**

- **Son kullanma etiketi ile rengi çelişiyor (gerçek hata, düşük):** `MedicinesScreen/helpers.ts:27` `differenceInDays`, `:108` `differenceInCalendarDays` kullanıyor. Hatırlatma eşiğinden bir gün önce (30 günlük ayarda 31 gün kala) yazı "SKT Yakında", renk yeşil. Geçersiz tarih de `unknown` yerine `ok` dönüyor. Çözüm: `:27`de takvim günü + `isValid`.
- **İlaç kataloğuna yazma hiç çalışmıyor (gerçek hata, görünür etkisi yok):** Bu maddenin ilk hâli yanlıştı; istek `firestore.rules:319`a ulaşmıyor. `addedByUserId` hep `undefined` olduğu için SDK, isteği göndermeden `invalid-argument` veriyor. Yalnız `undefined` düzeltilirse çevrimdışı barkod araması takılır (`await setDoc` onay bekler). Çözüm: `saveToFirebase` ve `addMedicine` silinsin, kural kapalı kalsın.
- **Ses tuşuyla susturma (hata değil, yarım özellik):** Kotlin yarısı var, JS yarısı git geçmişinde hiç yok; kullanıcıya vaat eden metin bulunmadı. K13 kararı geçerli.

**İnceleme sırasında bulunanlar**

- **SOS, hiçbir kayıt gitmese de "iletildi" diyebiliyor (yüksek):** `caregiverService.ts:683` `catch` içinde de `sentCount++` yapıyor, `:688` sayıyı bakıcı sayısına tamamlıyor, sonuç hep `success: true`. Yazma askıda kalırsa zaman aşımı yok, ekran "gönderiliyor"da kalıyor. Bakıcı listesi okunamazsa da "bakıcı bulunamadı" deniyor (`getCaregivers` hatada `[]` döner).
- **Bakıcı, okuyamadığı programı "%100" görüyor (orta):** `getPatientMedicines` / `getPatientReminderTimes` hatada `[]` dönüyor, `getPatientFullSchedule` boş listeyi %100 sayıyor (`CaregiverPatientDetailModal.tsx:507`).
- **`server/functions/diagnose.js`** elle çalıştırılınca kullanıcı adlarını, e-postalarını ve token'ların ilk 20 karakterini konsola yazıyor (silme listesinde).

# 5. Büyük dosyalar (yalnız öneri)

Sıra: önce en az riskli olan. `BatchMedicineImportModal.tsx` (1.350 satır) → `CaregiverPatientDetailModal.tsx` (1.460) → `caregiverService.ts` (1.627) → `App.tsx` (1.781) → `medicineStore.ts` (2.511). Son ikisi alarm zincirine dokunduğu için en sona kalmalı.
