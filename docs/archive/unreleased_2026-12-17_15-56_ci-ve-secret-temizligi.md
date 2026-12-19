# CI Onarımı ve Credential Hijyeni

**Tarih:** 2026-12-17 15:56 (Europe/Istanbul)  
**Sürüm:** Unreleased  
**Kapsam:** Server CI, mobil regression testleri, lockfile, credential metin temizliği

## Yapılanlar

- Server manifestine `lint`, `typecheck` ve `test` komutları eklendi. Jest + ts-jest + Supertest ile `/health` için HTTP smoke testi yazıldı. Express uygulaması testte import edilebilmesi için `listen()` yalnızca entrypoint olarak çalıştırıldığında çağrılıyor.
- Server `package-lock.json` güncellendi. `npm ci --ignore-scripts` ve `npm ci --ignore-scripts --dry-run` başarılı.
- Mobil pakete CI'nin çağırdığı `test:settings`, `test:caregiver` ve `test:critical` scriptleri eklendi.
- Server CI’de `Run ESLint` gerçek lint, `Check formatting` ise ayrı Prettier kapısı olarak tanımlandı. Server kaynakları strict TypeScript error handling ve Composio SDK request schema’sına uyarlandı.
- Düz metin credential belgelerden çıkarıldı; ignored `scripts/` altındaki CodeFast/TokenHarbor çağrıları da environment variable’dan anahtar alıyor ve anahtar yoksa fail-fast ediyor.
- Secret içeren son commit aktif, yayınlanmamış branch’te amend edildi. `git log --all -S` hâlâ eski `9c19b34` commitini iki yerel branch’te buluyor: `claude/app-features-check-c4f147` ve `overnight/2026-11-12`; remote branch’lerin eski commit’i içerdiği doğrulanmadı. Bu yerel tarihler yıkıcı rewrite gerektirdiğinden ayrıca ele alınmalı.

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| Server `npm ci --ignore-scripts` | Başarılı |
| Server `npm ci --ignore-scripts --dry-run` | Başarılı |
| Server `npm run lint` | 0 error / 0 warning |
| Server `npm run format:check` | Başarılı |
| Server `npm run typecheck` | Başarılı |
| Server `npm test` | 1 suite / 1 test başarılı |
| Mobile `npm run test:settings -- --silent` | 5 suite / 22 test başarılı |
| Mobile `npm run test:caregiver -- --silent` | 7 suite / 88 test başarılı |
| Mobile `npm run test:critical -- --silent` | 8 suite / 96 test geçti; 1 suite ve 32 test skip |
| Mobile `npm run typecheck` | Başarılı |
| Mobile `npm run lint` | 0 error / 233 warning (mevcut borç) |
| Mobile `npm test -- --runInBand` | 238 suite geçti, 3 skip; 2494 test geçti, 86 skip; 10k stress 0 hata / 12,642 log-sn |
| Android `./gradlew assembleDebug --no-daemon` | İlk build BUILD SUCCESSFUL; config refactor sonrası incremental build de BUILD SUCCESSFUL (1125 task; debug APK 122,744,762 bytes) |
| Android JDK/SDK/NDK | Gradle JVM 17.0.18; SDK platform android-35, build-tools 35.0.0, NDK 27.0.12077973 mevcut |
| Android `assembleRelease --no-daemon` | BUILD SUCCESSFUL; 1405 task; APK 59,956,232 bytes |
| `apksigner verify --verbose` | v2 signature valid; 1 signer; SHA-256 `fdcc3859a87256ab43157e80c8e45230d253a4cc345916892e6fde5242e8d60d` |
| Android `bundleRelease` | BUILD SUCCESSFUL; AAB `48,698,199` bytes; `jarsigner` exit 0; offline bundletool validate/dump exit 0 |
| Firestore rules behavioral emulator test | 32/32 geçti |
| Account deletion emulator test | 2/2 geçti; unrelated user korunuyor, retry idempotent |
| Mobile coverage | Statements 51.07%; branches 40.6%; functions 45.7%; lines 51.45% |
| Exact secret scan (working tree, docs/scripts + active refs) | Çalışma ağacında 0; eski commit iki local branch’te mevcut |
| `git diff --check` | Temiz |

## Açık kalanlar

- Sağlayıcı panelinde credential iptali/rotasyonu yapılmadı.
- Eski credential içeren commit iki stale local branch’te tutuluyor; tüm branch tarihçesini rewrite etmedim, çünkü bu branch’lerdeki kullanıcı çalışmasını etkileyebilir. Eski reflog/object’lar da ayrı GC kararı gerektiriyor.
- Server `npm audit` son kurulumda 77 advisory bildirdi (8 low, 31 moderate, 35 high, 3 critical); kapsam ve düzeltme ayrıca incelenmeli.
- Kullanıcının mevcut mobil çalışma ağacı değişiklikleri korunmuştur; bu işlemde commit/stash yapılmadı.
- Expo `app.json` root duplicate alanları kaldırıldı; version/platform/AdMob config tek canonical `expo` kaynağına taşındı. `sync-version.js` yalnız canonical alanları güncelliyor, config testleri buna göre yenilendi. AdMob `androidAppId` kurulu Expo plugininin gerçek `plugins` sözleşmesine geçirildi.
- Google Mobile Ads plugini Android `androidAppId` ile doğru native config üretiyor; build logundaki iOS `iosAppId` uyarısı iOS yapılandırmasının henüz yapılmadığını gösteriyor.
- Release APK dedicated keystore ile üretildi ve apksigner v2 doğrulamasından geçti; `adb devices` bağlı cihaz döndürmediği için Play Console yükleme/cihaz smoke testi henüz yapılmadı.
- `server/functions/deleteMyAccount.js` ve `index.js` Node syntax/export kontrolünden geçti; callable `europe-west1` region’ına hizalandı. `npm ci --ignore-scripts --dry-run` başarılı. Sentetik Auth/Firestore emülatöründe unauthenticated ret, yalnızca çağıranın verisinin recursive silinmesi, ilişkili davet/relationship temizliği ve idempotent retry testleri 2/2 geçti. `firebase functions:list` projectte `deleteMyAccount` v2 callable functionının europe-west1 / Node 22 olarak mevcut olduğunu doğruladı. Bu oturumdaki yeniden deploy denemesi billing/Secret Manager API’den 403 ile durdu; authenticated production smoke testi ve güncel kaynakla birebir deployment doğrulaması hâlâ açık.
- `ARCHITECTURE.md`, `docs/tasks/todo.md`, `CLAUDE.md` ve kök `README.md` eski 1.3.2/Antigravity Kit/257-test/web metriklerinden güncel 2.5.1, 238-suite, 2.494-test, CI/E2E ve release doğrulama durumuna taşındı.
- Android native manifest AdMob placeholderı doğrudan canonical Expo plugin configinden doldurulacak şekilde bağlandı; paketlenmiş 2.5.1/versionCode 95 release APK manifestinde gerçek `androidAppId` doğrulandı. Dedicated keystore ile APK ve AAB üretildi, APK v2 imzası doğrulandı. Son artifact SHA-256: APK `216F6CB186CB38A4F50725F100E612C2DDFB4DE8857C39B74420BF90591C27C8`, AAB `15216AB9D5D171A040A7F3F56D04B31CBDB4A7141652B957FACA3B4CAD756060`.
- Maestro E2E workflow’unda native `android/` kaynaklarını ezip atan `expo prebuild --clean` kaldırıldı; root `.maestro` yolları düzeltildi ve giriş ekranına stable testID’ler eklendi. CI release APK’ya AdMob metadata kapısı ekledi. Login/AccountDeletion regression paketi 3 suite / 23 test geçti.
