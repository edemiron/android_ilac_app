# 📋 İlaç Hatırlatıcı — Uygulama Durum Raporu

**Rapor Tarihi:** 10 Eylül 2026
**Hazırlayan:** Anti Agent (Antigravity)
**Kapsam:** Depo kökü, `mobile/` (React Native), `server/` (Cloud Functions + deneysel Express), `docs/`, canlı Firebase durumu

---

## 1. Yönetici Özeti

İlaç Hatırlatıcı; hasta/yaşlı hedef kitlesi için doz takibi, kesintisiz alarm, bakıcı (refakatçi) köprüsü ve AI destekli ilaç tanıma sunan, **Android odaklı, klinik güvenlik öncelikli** bir React Native uygulamasıdır. Proje **v2.4.0 (versionCode 82)** seviyesinde olup; 21 ekran, 654 kaynak dosyası, ~2.300 birim/entegrasyon testi ve canlı Firestore güvenlik kurallarıyla yayına hazırlık aşamasındadır.

**Öne çıkanlar:**
- ✅ Derleme/typecheck temiz (`tsc --noEmit` bu oturumda doğrulandı), 153 test dosyası mevcut; CHANGELOG kayıtlarına göre son durum 223 suite / ~2.350 test yeşil.
- ✅ Son release APK: `IlacHatirlatici_v2.4.0_release.apk` (~59,9 MB), 7 Eylül 2026, Samsung Galaxy Tab S7 FE + Xiaomi cihazlarında doğrulandı.
- 🔒 Canlı güvenlik: Firestore kuralları sertleştirilmiş ve deploy edilmiş; Secret Manager'a taşınmış AI anahtarları; yetki denetimli FCM token yolu.
- ⚠️ Yayın öncesi açık maddeler: son anahtar rotasyonu, Google Sign-In canlı testi, Play App Signing SHA-1 kaydı, KVKK aydınlatma metninin hukuki tamamlanması.

---

## 2. Uygulama Kimliği & Sürüm Bilgisi

| Alan | Değer |
| :--- | :--- |
| Uygulama Adı | İlaç Hatırlatıcı (IlacHatirlatici) |
| Paket Adı | `com.ilachatirlatici` |
| Sürüm | **2.4.0** (`package.json`, `app.json`, `build.gradle` üçünde senkron) |
| versionCode | **82** |
| Platform | Android (min SDK 24) — iOS klasörü depoda yok; Android birincil |
| Framework | React Native **0.81.5** + Expo **54** + TypeScript 5.9 |
| New Architecture | Açık (`newArchEnabled: true`) |
| Dil | TypeScript (strict), Türkçe UI |
| Son APK | `apk/IlacHatirlatici_v2.4.0_release.apk` (7 Eyl 2026, 59.861.052 bayt) |
| CI/CD | GitHub Actions (`mobile/.github/workflows/`) — lint, typecheck, test, assembleRelease/bundleRelease |
| Git Dalı | `fix/critical-issues-and-improvements` (temiz; yalnızca `scripts/` untracked) |

Kritik Android izinleri manifest + app.json'da tanımlı: `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `USE_FULL_SCREEN_INTENT`, `RECEIVE_BOOT_COMPLETED`, `FOREGROUND_SERVICE`, `POST_NOTIFICATIONS`, `WAKE_LOCK`, kamera ve konum.

---

## 3. Mimari

**Model:** Clean Layered Architecture + GoF Presenter/Controller deseni. Görünüm katmanı iş mantığı taşımaz; her ekran bir `use*Controller` hook'u ve modüler alt bileşenlerle ayrıştırılmıştır.

```
mobile/src/
├── screens/       21 ekran (Home, Alarm, Medicines, AddMedicine, Statistics,
│                  Caregiver, CaregiverInvite, Security, Settings, Premium,
│                  DutyPharmacy, Interactions, Prospectus, BarcodeScanner,
│                  Onboarding, Login, Register, TtsSettings, Permissions,
│                  NotificationCenter ...)
├── components/    94 alt bileşen (common / addMedicine / settings / home)
├── services/      firestoreSync, authService, aiMedicineService (Gemini),
│                  drugInteraction (RxNav + yerel fallback), backupRestore,
│                  pdfReport, pharmacyService, purchaseService (IAP)
├── stores/        Zustand — medicineStore + modüler slice'lar
├── contexts/      Auth, Theme, Language, Alert
├── domain/        wheelDateModel, deletions (tombstone), klinik sabitler
├── hooks/         useResponsiveLayout, useCaregiver...
├── theme/         Dinamik tema token'ları (açık/koyu/oto)
├── utils/         alarmSoundManager, advancedSpeech (TTS), pinCrypto,
│                  syncQueue, outboxStore/outboxFlusher, imageCapture,
│                  logger, notifications/ (Notifee + alarm motoru)
└── __tests__/     153 test dosyası
```

**Native taraf (Kotlin):** `AlarmModule.kt` (tam ekran alarm kapısı), `BootReceiver.kt` + `BootTaskService.kt` (DirectBoot sonrası alarm yeniden kurulumu, 120 sn görev bütçesi), `WheelSoundModule.kt` (SoundPool ile çark tıkırtısı), `DirectBootAlarmHelper.kt` (DE Storage aynası).

**Kritik güvenlik desenleri:**
- PIN: 32-byte salt + 10.000 round SHA-256 stretching, constant-time karşılaştırma, 5 hatalı denemede kilitlenme; `expo-secure-store` (Keystore).
- Offline-First: optimistic UI + AsyncStorage + 500-batch Firestore senkronu + **kalıcı outbox** (ağ kesintisinde doz kaydı/bakıcı uyarısı kaybolmaz).
- Tombstone kayıt defteri ile kasıtlı silmelerin buluta yayılması — "yerelde yok" tahminiyle silme kaldırıldı (Y1/Y2).

---

## 4. Özellik Seti (v2.4.0 itibarıyla)

- 💊 **Doz planlama:** çoklu doz, erteleme (snooze), atla/al, kaçırılan doz triyajı, stok uyarısı.
- ⏰ **Kesintisiz alarm:** Notifee + native AlarmModule, tam ekran kilit alarmı, DirectBoot, ses/titreşim/TTS, hayati ilaçta %80 ses tabanı kalkanı.
- 👥 **Bakıcı sistemi:** 8 haneli davet kodu (sunucuda CSPRNG, rate-limit), QR eşleşme, canlı takip, SOS (konum + telefon), FCM token yoluyla yetki denetimli bildirim.
- 📊 **Klinik karne:** uyum istatistikleri, takvim, doktor PDF raporu, vital korelasyonu (tansiyon/şeker/nabız).
- 🤖 **AI:** Gemini (Cloud Function + Secret Manager) ile e-Reçete/kutu fotoğrafından ilaç tanıma, ilaç-gıda etkileşim uyarıları (yerel klinik matris + RxNav fallback), prospektüs — Zod doğrulamalı, zorunlu feragat metinli.
- 🆘 **ICE:** Acil tıbbi kimlik kartı, kan grubu, 112 arama.
- 🏥 Nöbetçi eczane (GPS/ilçe), TİTCK canlı ilaç arama, barkod tarama (VisionCamera).
- 🎨 Tema motoru (açık/koyu/oto, parlama önleyici geçiş), tablet 2 sütunlu responsive düzen, çark tarih seçici.
- 💰 Premium (IAP) katmanı, reklam SDK (AdMob) tanımlı.

---

## 5. Arka Uç ve Bulut

| Bileşen | Durum |
| :--- | :--- |
| Firebase Auth | Aktif — Google Sign-In + e-posta; anonim giriş koddan yasaklandı (kural katmanında da) |
| Firestore | Canlı; koleksiyonlar: `users`, `caregiverInvites`, `caregiverRelationships`, `globalMedicines` |
| Firestore Rules | **Sertleştirilmiş ve canlıda** (~19 KB; K1 davet zinciri, K2 anonimlik, K3 append-only doz kaydı, `config/` kapalı, subscription tier yazma açığı kapalı) — 32 senaryoluk davranışsal testle kilitli |
| Cloud Functions | Node 22, canlıda 8 fonksiyon (`index.js`); `geminigenerate`, `geminisearch`, `caregiverInvites`, `notify` (FCM token), `deleteMyAccount` vb. |
| Sır Yönetimi | Google Secret Manager (`GEMINI_API_KEY`); istemcide/APK'da API anahtarı yok |
| AI Sağlayıcı | Yalnızca **Google Gemini** (Anthropic/Claude yolu tamamen kaldırıldı) |
| Deneysel Express | `server/src` (Composio/Resend) — **hiçbir yere deploy edilmiyor**; yalnızca yerel prototip |
| FCM | Topic yayını kaldırıldı (v1.8.5 veri sızıntısı düzeltmesi); token-per-caregiver yetkili yol canlıda çalışıyor |

---

## 6. Test, Kalite ve Doğrulama

- **Jest:** 153 test dosyası; CHANGELOG son durumu **223 suite / ~2.350 test — %100 yeşil**, `tsc --noEmit` **0 hata** (bu rapor sırasında yeniden doğrulandı), ESLint 0 error.
- **Özel testler:** 10k kullanıcı kaos stresi (12.800+ log/sn), `securityAudit`, `offlineResilience`, `resourceCleanupAudit`, davranışsal Firestore kural testleri (emülatör), a11y kapısı, kaynak-tarama sözleşme kapıları (Kotlin/route/notifee yükü).
- **"Kapının ısırması" kültürü:** her kritik düzeltme, kusurun yeniden konulduğu mutasyon provasıyla testin kırıldığı gösterilerek kilitleniyor.
- **Cihaz laboratuvarı:** Samsung Galaxy Tab S7 FE (SM-T733) ve Xiaomi (24030PN60G) üzerinde ADB doğrulamaları; ekran görüntüleri kökte arşivli.
- **Husky/lint-staged:** commit öncesi ESLint + Prettier kapısı.

---

## 7. Bilinen Riskler & Açık Maddeler (Yayın Öncesi)

### 🔴 Yüksek (dış işlem gerektiren)
1. **A1 — Son anahtar rotasyonu:** `GEMINI_API_KEY`'in bir kez daha döndürülmesi öneriliyor (eski ad formu denetim loglarında kaldığı için). Kod tarafı tamam. Ayrıca Firebase Web API anahtarına Android paket + SHA-1 kısıtlaması eklenmeli.
2. **A3/A3b — Google Sign-In:** canlı test senin adımın (çıkış yapmak yerel veriyi siler); **Play App Signing kullanılacaksa** Play'in yeniden imzalama SHA-1'i `google-services.json`'a eklenmeli — aksi halde mağaza sürümünde `DEVELOPER_ERROR` (yerel testte görünmez).
3. **A5 — KVKK:** aydınlatma metni taslak ("Hukuki inceleme bekliyor"); şirket bilgileri, saklama süreleri, KVKK m.9 taahhüt yolu, gizlilik politikası URL'si boş. Uygulamada ayrı **rıza ekranı** henüz yok.

### 🟡 Orta (kod/doğrulama)
4. **A4 — Hesap silme:** kod + modal tamam; canlıda `deleteMyAccount` deploy sonrası test hesabıyla uçtan uca denenmedi.
5. **A6 — Barkod:** yazılım yolu logcat ile kanıtlı; gerçek kutu barkodu + TİTCK eşleşmesi cihazda denenmeli.
6. **A8 — AI fotoğraf akışı:** v1.9.1 düzeltmesi sonrası cihazda uçtan uca denenmedi; isteğe bağlı iyileştirme: görseli gönderim öncesi küçültme (`expo-image-manipulator`).
7. **Faz 2:** artımlı senkron (13b), çift Firebase yığını teke indirme (15), iki push sisteminin (Expo Push + FCM) birleşmesi.
8. **Faz 3:** onboarding'de gerçek 10 sn alarm testi (21), gerçek i18n (`react-i18next`, #23).
9. **Faz 4:** ölü kod/barrel temizliği (#25), type-aware ESLint (#27), `server/functions` için bağımsız jest yapılandırması (#28).

### 🟢 Gözlemler
- `README.md` kökte Antigravity-Kit şablonudur; uygulamaya özel değildir — güncellenmesi tavsiye edilir.
- `firestore-debug.log` (~100 KB) ve `dump_*.xml` cihaz dökümleri kökte duruyor; depo hijyeni için temizlenebilir.
- Kotlin boot yolunun davranışsal onayı için cihazda `BOOT_COMPLETED` senaryosu + logcat doğrulaması henüz yapılmadı (kaynak-tarama kapısı ile korunuyor).

---

## 8. Sürüm Geçmişi Özeti (son bölüm)

| Sürüm | Tarih | Başlık |
| :--- | :--- | :--- |
| 2.4.0 | 07.09.2026 | Samsung Tab S7 FE tablet UI/UX optimizasyonu |
| 2.3.0 | 07.09.2026 | Tablet dashboard ve tema geçiş optimizasyonu |
| 2.2.0 | 07.09.2026 | UI/UX tema motoru ve cihaz optimizasyonu (useResponsiveLayout) |
| 2.1.x | 06–07.09.2026 | Hasta-bakıcı güvenlik/senkron, çark seçici, koyu mod |
| 2.0.x | 06.09.2026 | Akıllı klinik ekosistem, ICE, vital korelasyonu (MAJOR) |
| 1.9.x | 05–06.09.2026 | DirectBoot sentinel, ses kalkanı, kaçırılan doz kalkanı |
| 1.8.x | 03.09.2026 | Güvenlik turu: FCM sızıntı, hesap silme, Google giriş, erişilebilirlik, emoji/A11Y |

---

## 9. Sonuç ve Öneriler

1. **Yayın için kritik yol:** A1 anahtar rotasyonu → A3b (AAB kullanılacaksa) → KVKK metni hukuk onayı → canlı test turu (A3, A4, A6, A8).
2. **Unreleased bandında biriken düzeltmeler** (kalıcı outbox K5, AI çıktı doğrulaması K6, senkron Y1/Y2, Kotlin derleme düzeltmeleri, WheelDatePicker, drugInteraction fallback) **yeni bir release (öneri: 2.4.1) ile sahaya inmemiş** — yayından önce sahaya çıkmaları önemli.
3. **Telemetri:** sürüm yayılımı ölçülemiyor (`APP_VERSION` yalnızca Ayarlar'da gösteriliyor) — davet kodu daraltma planı için `appVersion` telemetrisi şart.
4. **Mimari borç** (çift Firebase yığını, çift push sistemi, i18n) yayın sonrası yol haritasında programlı biçimde duruyor.

Detaylar: `docs/YAYIN_ONCESI_ACIK_MADDELER.md`, `docs/GELECEK_YOL_HARITASI_MASTER_ROADMAP.md`, `CHANGELOG.md`, `ARCHITECTURE.md`.