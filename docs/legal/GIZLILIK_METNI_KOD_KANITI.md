# Gizlilik politikası ve mağaza metni: kod kanıtı ve hukukçu listesi

**Tarih:** 27 Aralık 2026 · **Satır atıfları:** `69f0fb0` (v2.5.1, 28 Aralık 2026'da alarm/bakıcı dalı birleşince yenilendi)
**İlgili metinler:** [gizlilik politikası](../store/GIZLILIK_POLITIKASI_PRIVACY_POLICY.md) · [mağaza metni](../store/STORE_LISTING_AND_ASO_KIT.md) · [KVKK aydınlatma metni taslağı](KVKK_AYDINLATMA_METNI_TASLAK.md)

Yollar `mobile/src/` altındadır; başka yerdeyse tam yazılmıştır. Kod okunarak doğrulandı; telefonda ağ trafiği izlenmedi.

## 1. Gizlilik politikası

| Eski cümle | Yeni metin (bölüm) | Kanıt |
|---|---|---|
| KVKK, GDPR ve Google Play ile "tam uyumlu" | "istediği bilgileri vermek için hazırlanmıştır" (1) | KVKK taslağı incelenmemiş; rıza metni hukukçu onayı bekliyor (4. bölüm) |
| Veriler "yalnızca cihazınızda" durur | Hesapla girip eşitlemeye izin verince Firebase'e kopyalanır (1, 2, 9) | `services/firestoreSync.ts:223`, `contexts/AuthContext.tsx:110`; misafir: `AuthContext.tsx:311` |
| "şifreli/güvenli" saklanır | Uygulama ayrıca şifrelemez; uçtan uca şifreli değildir (1, 7) | `stores/medicineStore.ts:2417` (düz AsyncStorage), `__tests__/security/encryptionClaims.test.ts` |
| *(yoktu)* Reçete, sağlık günlüğü ve tıbbi kimlik yalnız telefonda | (2) | `services/prescriptionService.ts:55`, `stores/symptomStore.ts:88`, `stores/medicalIdStore.ts:97`; `firestoreSync.ts` bunları göndermiyor |
| *(yoktu)* Telefon numarası, saat dilimi | (2) | `services/caregiverService.ts:1084` ve `:1091`, `services/userTimeZoneSync.ts:50` |
| Etkileşim "yerel olarak analiz" edilir | İlaç adları RxNav'a, yapay zekâ sekmesinde liste yapay zekâ sağlayıcısına gider (3) | `services/drugInteraction.ts:578`, `useInteractionsController.ts:55` ve `:76`, `BatchMedicineImportModal.tsx:243`; gönderilen alanlar: `services/aiMedicineHelpers.ts:147` |
| Fotoğraf telefonda ayrıştırılır, "izniniz dışında" saklanmaz | Fotoğraf sunucu üzerinden yapay zekâ sağlayıcısına gider; sunucu kaydetmez (3, 4) | `hooks/useAddMedicine.ts:553`, `BatchMedicineImportModal.tsx:154`, `server/functions/index.js:186` |
| *(yoktu)* Yapay zekâ için giriş gerekir; yalnız kullanım sayacı tutulur | (3) | `server/functions/index.js:187`, `server/functions/aiGuard.js:69` |
| *(yoktu)* TİTCK, Google belge görüntüleyici | (3) | `services/titckProspectusService.ts:180` ve `:39` |
| *(yoktu)* Expo bildirim hizmeti | (3) | `services/caregiverNotificationService.ts:70` (yedek yol) ve `:303` |
| Crashlytics ve Analytics "anonim" | "Anonim" sözü kaldırıldı; ne toplandığı yazıldı (3) | `components/common/ErrorBoundary.tsx:53`; `mobile/android/app/build.gradle:369` (Analytics ekli, manifest'te kapatan ayar yok) |
| Reklam gösterilir, Premium ile kaldırılır | Bu sürümde reklam gösterilmez (3) | Reklam bileşenini (`components/common/AdBanner.tsx`) hiçbir ekran kullanmıyor; onu gösteren tek düzen silindi. Satın alma bağlı değil |
| "En yakın nöbetçi eczaneleri haritada gösterir" | Google Haritalar'da arama açar (5) | `services/pharmacyService.ts:58` (liste bilerek boş) ve `:245` |
| "Geçmiş konum kaydı tutulmaz" | Konum kaydedilmez, sunucuya gitmez; SOS konum göndermez (5) | Konumu yalnız `useDutyPharmacyController.ts:59` alıyor; SOS: `EmergencySosModal.tsx:199` |
| *(yoktu)* Bakıcı bölümü | (6) | `firestore.rules:130-191`, `caregiverService.ts:167`, `server/functions/inviteService.js:53`, `server/functions/index.js:296`, `:472` ve `:536` |
| PIN "donanımsal anahtarlıkta", Zod doğrulaması | Özet güvenli depoda, buluta gitmez (7); Zod cümlesi çıkarıldı, gizlilikle ilgisi yok | `utils/security/pinCrypto.ts:12`, `utils/security.ts:19`, `domain/settingsScope.ts:45` |
| *(yoktu)* HTTPS, Android yedeği kapalı | (7) | `network_security_config.xml:4`, `AndroidManifest.xml:57` |
| "Tüm verilerini" JSON olarak alabilir | Yalnız ilaç, saat, doz kaydı ve ayar (8) | `services/backupRestoreService.ts:45` |
| *(yoktu)* PDF raporu ve WhatsApp mesajını kullanıcı gönderir | (8) | `services/pdfReportService.ts:530`, `components/addMedicine/MedicineAddedCelebrationModal.tsx:140` |
| Uygulamayı kaldırmak veya "Verileri Sıfırla" hepsini siler | Kaldırmak sunucudakini silmez; doğru yol hesap silme (8) | `server/functions/deleteMyAccount.js`, `SessionSection.tsx:55`, `medicineStore.ts:2205`. "Tüm Verileri Sil" yalnız gizli geliştirici bölümünde (`SettingsScreen.tsx:261`) |
| *(yoktu)* Silmeden sonra kalanlar, 90 günlük silme kaydı | (8) | `stores/helpers/builders.ts:181` (listede telefon numarası ve PIN yok), `domain/deletions.ts:60` |

Bakıcı hesabı silme cümlesi (Türkçe ve İngilizce) değişmedi. İngilizce özet, Türkçe metnin kısaltmasıdır.

**İncelemeden farklı çıkan nokta:** İnceleme, SOS çağrısında konumun Firestore'a yazıldığını söylüyordu. Servis konum alabiliyor (`caregiverService.ts:604`), ama tek çağıran ekran konum geçirmiyor. Bir gün bağlanırsa politika (5), İngilizce özet ve mağaza izin açıklaması da değişmelidir.

## 2. Mağaza metni

| Eski iddia | Yeni metin | Kanıt |
|---|---|---|
| Kısa açıklama (87 karakter) | 74 karakterlik yeni cümle | Dosyanın kendi sınırı 80 karakter |
| "dev 28px yazı, 64px buton" | "daha büyük yazılar ve düğmeler" | `theme/a11y.ts:186` (1,2 kat) ve `:192` (56) |
| Form "saniyeler içinde otomatik dolsun" | Fotoğrafın Google'a gittiği, internet ve giriş gerektiği yazıldı | 1. bölümdeki fotoğraf satırı |
| Nöbetçi eczaneleri adres ve telefonla listeler (iki yerde) | Google Haritalar araması açar | `services/pharmacyService.ts:58` ve `:245` |
| Tehlikeli ilaçları "ekler eklemez tespit eder" | Bilinen birliktelikleri kontrol eder; her etkileşimi yakalayamaz | `hooks/useAddMedicine.ts:471`, `services/drugInteraction.ts:426` (kapsam "limited") |
| "resmi bir klinik rapor" | "PDF rapor" | Raporu uygulama üretiyor: `services/pdfReportService.ts` |
| "%100 çevrimdışı çalışır", "kusursuz çalışır" | Alarm ve kayıt çevrimdışı; fotoğraf, bakıcı ve eczane için internet gerekir | 1. bölümdeki yapay zekâ, bakıcı ve harita satırları |
| "%100 GİZLİLİK VE VERİ GÜVENLİĞİ", "cihazınızda güvenle saklanır" | "GİZLİLİK VE UYGULAMA KİLİDİ"; misafir ve hesaplı kullanım ayrı yazıldı | `firestoreSync.ts:223`, `AuthContext.tsx:311`, `caregiverService.ts:167` |
| "Maksimum Güvenlik: 10.000 Round SHA-256…" | "Uygulama Kilidi: PIN ve parmak izi / yüz tanıma" | `pinCrypto.ts:12`: yalnız PIN'i korur, sağlık verisini değil |
| Kamera izni açıklaması | Fotoğrafın yapay zekâ hizmetine gittiği eklendi | `useBarcodeScannerController.ts:79`, `useAddMedicine.ts:553` |
| *(yoktu)* Konum izni açıklaması | Eklendi | `AndroidManifest.xml:4-5`, `useDutyPharmacyController.ts:59` |

**Bilerek dokunulmadı, karar sizin:** "ASLA KAÇIRILMAYAN ALARMLAR" (kesin söz; pil kısıtlaması olan telefonlarda tutmayabilir), "Türkiye'nin en gelişmiş", "Sıfır Donma". Dosyadaki sürüm hâlâ 1.3.5; uygulama 2.5.1. "10.000+ ilaç" doğru: yerleşik listede 18.088 kayıt var.

## 3. Hukukçunun onaylaması gerekenler

| İşaret | Karar |
|---|---|
| H1 | Veri sorumlusunun unvanı. "Geliştirici Ekibi" tüzel kişi değil. E-posta adresi çalışıyor mu? |
| H2 | "Tam uyumlu" yerine yazılan cümle yeterli mi? |
| H3 | Analytics ve Crashlytics'in hukuki sebebi. İkisi de açık geliyor ve uygulamada kapatma seçeneği yok. Reklam bileşeni kaldırılacak mı, beyan mı edilecek? |
| H4 | Yapay zekâ aracısının (yuanyuaicloud.cn) saklama süresi, eğitimde kullanımı ve veriyi hangi şirkete ilettiği. Sitesinde gizlilik politikası yok. KVKK taslağı bu teyit yoksa özelliğin yayına çıkmamasını istiyor |
| H5 | Yurt dışına aktarımın dayanağı (KVKK m.9): Google, RxNav (ABD), Expo. Firestore'un bölgesi de teyit edilmeli |
| H6 | "Şifrelemez" ve "teknik olarak erişebiliriz" cümleleri. KVKK Kurulu'nun özel nitelikli veriler için kriptografik saklama beklentisi (2018/10 sayılı karar) ayrıca değerlendirilmeli |
| H7 | Doz kayıtlarının saklama süresi; çökme ve kullanım verisinin hesapla birlikte silinmemesi |
| H8 | 18 yaş sınırı ve açık rıza: (a) uygulamadaki rıza metninin onayı (`components/privacy/consentCopy.ts`), (b) geri almada buluttaki kopya kullanıcıya soruluyor (`services/consentActions.ts` → `deleteCloudCopy`); bu yeterli mi, kendiliğinden silinmeli mi, (c) kararın yalnız telefonda ve telefon başına saklanması ispat için yeterli mi, (d) RxNav'a giden ilaç adları rızaya bağlanmalı mı, (e) SOS çağrısı izinden bağımsız gidiyor; dayanağı ne |

## 4. Yayından önce giderilmesi gerekenler

- ✅ **Rıza ekranı eklendi (2026-12-28).** Eşitleme rızası hesapla girişte, yapay zekâ rızası ilk kullanımda sorulur; ikisi de Ayarlar → Gizlilik'ten geri alınır. Kapılar: `services/aiMedicineService.ts` (`callGeminiGenerate`), `services/firestoreSync.ts` (`isBlockedByConsent`), `services/caregiverNotificationService.ts`, `utils/outboxFlusher.ts`. Kanıt: `__tests__/privacy/`.
- **Rıza metni taslak.** Onaylanınca `config/legal.ts` içinde `CONSENT_TEXT_APPROVED = true` yapılır; o zamana kadar ekranda "Taslak metin" yazar.
- **Gizlilik politikası bağlantısı hazır ama gizli.** Adres `config/legal.ts` içindeki `PRIVACY_POLICY_URL` sabitine yazılınca Ayarlar'da ve rıza ekranında görünür.
- Play Console'daki "Veri güvenliği" formu bu metinle aynı şeyi söylemeli.
- **Politikada geçmeyen iki sunucu işi (28 Aralık birleşmesiyle geldi):** yönetim paneli için her gece yalnız toplu sayılar yazılır (`server/functions/adminStats.js:86`; ad, ilaç ve doz yok); hasta programını değiştirince bakıcının telefonuna yalnız hasta kimliğini taşıyan sessiz mesaj gider (`server/functions/scheduleChange.js:58`). Yazılıp yazılmayacağı hukukçuya sorulabilir.

**KVKK taslağının koda uymayan yerleri** (bu işte değiştirilmedi):

- 2.1: Telefon numarası yalnız bakıcı davetinde değil, profilde de alınıyor ve SOS ile bakıcıya gidiyor.
- 2.2: Sağlık günlüğü ve tıbbi kimlik kartı yok.
- 2.3 ve 5: Google Analytics yok.
- 5: Firebase Storage yazıyor, uygulama kullanmıyor. RxNav, TİTCK, Google Haritalar ve Expo yok.
- Konum hiç geçmiyor.
- 8: 2026-12-28'de koda göre düzeltildi.

**Kodda görülen ayrı hata (2026-12-27'de düzeltildi):** Tıbbi kimlik kartındaki "Kilit ekranında göster" anahtarı kilit ekranında hiçbir şey göstermiyordu. Anahtar kaldırıldı; form kartın telefon kilitliyken görünmediğini yazıyor. Politikaya bir şey eklemek gerekmiyor.
