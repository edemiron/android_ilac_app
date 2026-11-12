# Faz 3 Arşivi — Native Alarm Katmanı + Alarm Motoru + Tek Firebase Yığını & Auth

**Tarih:** 2026-09-11
**Depo:** `C:\Users\digienes\Documents\ila_v9_clean`
**Commit:** `ecd525a feat(native): Faz 3 - Kotlin alarm katmani (CNG plugin), Notifee motoru, tek firebase yigini + auth; 168 test`
**Kapılar:** `tsc` 0 · `eslint` 0 · `jest` 21 suite / 168 test yeşil · `gradlew assembleDebug` BUILD SUCCESSFUL

---

## 1. Teslimat İçeriği

### Native Kotlin (ürün: `native/android/app/src/main/java/com/ilachatirlatici/`)
| Dosya | Sözleşme |
| :--- | :--- |
| `AlarmModule.kt` | Eski depodan birebir; RN 0.81 new-arch altında güvenli çalışan `ReactContextBaseJavaModule` |
| `AlarmReceiver.kt` | `ACTION_ALARM_TRIGGER`, `KIND_MAIN`/`KIND_SNOOZE` + `buildNotificationId` snooze tuzu, FSI_CHANNEL `medicine-alarms-fsi-r1`, BAL opt-in, 120 sn FSI timeout, 30 sn WakeLock |
| `BootReceiver.kt` | `directBootAware`, 5 aksiyon (BOOT/LOCKED_BOOT/TIME_SET/TIMEZONE/MY_PACKAGE_REPLACED) → BootTaskService |
| `BootTaskService.kt` | `TASK_TIMEOUT_MS=120000`, `HARD_STOP_MS=165000` (API-34 `onTimeout` BİLEREK yok), `@Volatile isShutDown`, `shortService` |
| `DirectBootAlarmHelper.kt` | DE prefs aynası, 24s stale temizliği, `ilachatirlatici://home` showIntent |
| `WheelSoundModule.kt` | SoundPool + fallback |
| `MainActivity.kt` | Eski depodan birebir (kilit ekranı pencereleri) |
| `MainApplication.kt` | WidgetPackage + WorkManager KALDIRILDI (temiz proje); `AlarmPackage()` korundu |

`res/raw/`: 6 melodi wav + `wheel_tick.wav` + `alarm.mp3`; `res/drawable/ic_notification.xml`; `assets/`: icon/adaptive/splash/favicon.

### CNG Plugin: `plugins/withAlarmNative.js`
Prebuild sırasında: native kaynak kopyalama → manifest enjeksiyonu (receiver'lar `exported=false`/`directBootAware`, FCM varsayılan kanal **`tools:replace="android:value"`** — RN firebase messaging ile değer çakışmasını çözer) → MainActivity kilit ekranı attributeları.

### JS Motoru: `src/features/notifications/`
`triggerDate` (domain `isMedicineScheduledForDate` ile gün kuralları; smoke/forceNextDay), `schedule` (cancel-first; TIMESTAMP + SET_ALARM_CLOCK + allowWhileIdle; snooze 5 dk KIND_SNOOZE; test alarmı min 5 sn + `🧪` beyaz liste), `content` (tek kaynak, emoji YASAK — Extended_Pictographic kapısı), `channels` (+legacy temizlik), `quietHours`, `vibration`, `ids`, `config`, `behavior`, `sounds`, `cancel` (native kaynak kapanır — hayalet FSI bırakılamaz).

### Köprü + Destek
- `src/platform/alarm/nativeAlarm.ts` — ALM-12 TEK köprü; `ALARM_KIND_MAIN='main'`/`ALARM_KIND_SNOOZE='snooze'` (Kotlin ile aynı); graceful fallback; tüm OEM/volume/DE/FSI yüzeyi.
- `src/features/auth/{authService,AuthProvider}.ts` — Google + e-posta; **`signInAnonymously` yüzeyde YOK (negatif test)**.
- `src/utils/{logger,diagnosticTelemetry}.ts`, `src/config/defaultSettings.ts`.

---

## 2. Testlerin Yakaladığı GERÇEK Kusurlar

1. **Köprü yöntem adı uyuşmazlığı:** `cancelNativeAlarmNotification` köprüsü native'de olmayan `cancelAlarmNotification` imzasına delege ediyordu → canlı cihazda FSI bildirim iptali sessizce çalışmazdı. Test teşhis etti, düzeltildi (`cancelAlarmNotification` — Kotlin `AlarmModule.kt:721` ile kontrat doğrulandı).
2. **Tek-yığın ihlali:** `react-native-google-mobile-ads` eski manifestten sürüklenmişti → kaldırıldı (hem Karar 2 hem derleme).
3. **FCM manifest çakışması:** `default_notification_channel_id` çift bildirimi manifest merge'i kırıyordu → plugin'e `tools:replace` eklendi.

## 3. Ortam / Mimari Kararlar

- `android/`+`ios/` tamamen gitignore — CNG tekrarlanabilirliği `native/` + `plugins/withAlarmNative.js`'te.
- `google-services.json`: build kanıtı için GEÇİCİ kullanıldı, silindi; yeni Firebase projesinin dosyası Faz 6 (kullanıcı adımı 0.4).
- Jest bu ayarda `jest.mock('react-native')`'i çapraz modülde yakalamadığı için native köprüye **test seam'i** eklendi: `__overrideAlarmModuleForTesting` (üretimde inert, ADR-003).
- `app.json` kök seviye eski `name`/`displayName` anahtarları kaldırıldı (Expo uyarısı yok).

## 4. Doğrulama Komutları

```
npm run typecheck   # 0 hata
npm run lint        # 0 hata
npm test            # 21 suite / 168 test
npx expo prebuild --platform android --no-install --clean   # plugin çalışır
android\gradlew.bat assembleDebug -x lint                   # BUILD SUCCESSFUL → app-debug.apk
```

## 5. Sonraki Faz

Faz 4 — Veri & Senkron Çekirdeği: feature store'lar (god-store yok), kalıcı outbox + backoff, tombstone senkron (Y1), tam arşivlik doz geçmişi (Y2), Zod DTO sınırı, Y1/Y2/K5 negatif testleri.