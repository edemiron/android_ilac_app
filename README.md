# İlaç Hatırlatıcı

> Expo 54 / React Native 0.81 Android uygulaması: ilaç alarmı, doz takibi, bakıcı yönetimi ve güvenli reçete yardımcıları.

## Proje durumu

- Sürüm: `2.5.1` / Android `versionCode 95`
- Paket: `com.ilachatirlatici`
- Platform: Android 7+ (native alarm, Notifee, Firebase, TTS, Vision Camera)
- Mimari: Presenter/Controller + Clean Layered Architecture, offline-first Zustand store ve Firestore outbox senkronizasyonu
- Backend: Firebase Cloud Functions (`server/functions`) + bağımsız Express servis (`server`)

## Dizinler

| Dizin | Sorumluluk |
|---|---|
| `mobile/` | Expo/React Native uygulaması ve Android native katmanı |
| `server/` | Express API ve Firebase Functions kaynakları |
| `docs/` | Mimari, güvenlik, KVKK ve operasyon arşivleri |
| `scripts/` | Yerel audit yardımcıları; credential'lar environment variable’dan okunur |
| `apk/` | Yayın artifactleri için yerel arşiv alanı |

## Kurulum

### Mobil

```powershell
cd mobile
npm ci
Copy-Item .env.example .env
npm run typecheck
npm run lint
npm test -- --runInBand
```

`.env` içine Firebase, Google OAuth ve ilgili servis değişkenlerini ekleyin. `.env` commit edilmez.

### Server

```powershell
cd server
npm ci
npm run lint
npm run format:check
npm run typecheck
npm test
```

### Android build

JDK 17, Android SDK, build-tools ve NDK `27.0.12077973` gerekir.

```powershell
cd mobile/android
$env:JAVA_HOME = 'C:/Program Files/Eclipse Adoptium/jdk-17.0.18.8-hotspot'
$env:ANDROID_HOME = 'C:/Users/digienes/AppData/Local/Android/Sdk'
.\gradlew.bat assembleDebug --no-daemon
.\gradlew.bat assembleRelease --no-daemon
```

Release signing için `release-keystore.properties` ve keystore dosyası yerel tutulur; dosya yoksa Gradle local release için debug signing fallback’i kullanır.

## CI sözleşmesi

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) server tarafında lint, format, typecheck ve Jest; mobil tarafında typecheck, lint, settings/caregiver/critical regression ve coverage kapılarını çalıştırır.

Mobil regression komutları:

```powershell
npm run test:settings
npm run test:caregiver
npm run test:critical
```

## Firebase account deletion

`server/functions/deleteMyAccount.js` authenticated callable olarak `europe-west1` bölgesinde çalışır; kullanıcı verisini ve ilişkili bakıcı kayıtlarını silip Auth kaydını en son kaldırır. Function projectte listelenmektedir, ancak authenticated smoke test ve deploymentın güncel kaynakla birebir eşleşmesi billing/Secret Manager önkoşulu nedeniyle ayrıca doğrulanmalıdır.

## Güvenlik

- API credential'ları kaynak koda yazılmaz; audit scriptleri `CODEFAST_API_KEY` / `TOKENHARBOR_API_KEY` environment variable’larını kullanır.
- Firestore kuralları subscription yazımını istemciden kapatır.
- Sağlık verileri, reçete fotoğrafları ve doz kayıtları özel nitelikli veri kapsamındadır; [KVKK taslağı](docs/legal/KVKK_AYDINLATMA_METNI_TASLAK.md) hukuk incelemesi bekler.

## Güncel doğrulama

- Mobile: 238 Jest suite geçti, 2.494 test geçti; 3 suite/86 test koşullu skip.
- Stress: 10.000 sentetik kullanıcı, 0 hata, 12.642 log/sn.
- Server: ESLint, Prettier, TypeScript ve smoke test başarılı.
- Android: debug/release Gradle build başarılı; release APK v2 imzalı.
- Cihaz smoke testi: ADB cihazı bağlı değil.

Daha ayrıntılı mimari ve operasyon notları için [ARCHITECTURE.md](ARCHITECTURE.md), [CLAUDE.md](CLAUDE.md) ve [docs/archive/ARCHIVE_INDEX.md](docs/archive/ARCHIVE_INDEX.md) dosyalarına bakın.
