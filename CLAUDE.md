# CLAUDE.md

Claude Code için proje yönergeleri — her oturum başında yüklenir, kısa tutulur; detaylar referanslarda.

> **Dil:** Kullanıcı Türkçe konuşuyor — bu memory'de canonical kayıtlı. Açıklamalar Türkçe, kod blokları/komutlar/dosya yolları/teknik terimler orijinal hâliyle kalır. Kullanıcı İngilizce sorarsa yanıt dili İngilizce'ye döner.

---

## Proje Kimliği

**İlaç Hatırlatıcı** — Türkçe React Native (Expo SDK 54) Android uygulaması; ilaç alarmı + doz takibi + bakıcı yönetimi + premium abonelik + AI yardımcıları. v2.5.1 / Android versionCode 95. Premium ekranı var ama satın alma henüz bağlı değil (IAP kütüphanesi yok).

Depo: `mobile/` (RN/Android), `server/` (Express + Firebase Functions), `admin/` (yönetim paneli, Vite + React). Aktif `web/` paketi yok. Hedef: Android 7+, paket `com.ilachatirlatici`.

**Mimari, state, notification pipeline, güvenlik, bakıcı akışı ve backend →** [ARCHITECTURE.md](ARCHITECTURE.md)

---

## Hızlı Kurulum

```bash
cd mobile && npm ci
cp mobile/.env.example mobile/.env   # zorunlu: Firebase + Google OAuth key'leri
firebase deploy --only firestore:rules
```

Server/functions kurulumu, ABI yapılandırması, API key rotation runbook → [ARCHITECTURE.md](ARCHITECTURE.md) + [mobile/.env.example](mobile/.env.example).

---

## Kural Dosyaları Haritası (tek kaynak ilkesi)

Her kural türünün TEK bir kaynağı var; kopya oluşturma, yönlendir.

| Kural türü | Tek kaynak | Not |
|---|---|---|
| Claude Code proje yönergeleri | [CLAUDE.md](CLAUDE.md) | Kısa tut; detay ARCHITECTURE.md'de |
| Ajan çalışma protokolü (görev döngüsü, SemVer, teslimat, hakem) | [AGENTS.md](AGENTS.md) | [GEMINI.md](GEMINI.md) yalnız yönlendirir, içerik eklenmez |
| Firestore erişim kuralları | [firestore.rules](firestore.rules) | `firebase.json` bu dosyaya bağlı; başka kopya YOK. Sözleşme testi: `mobile/src/__tests__/security/firestoreRules.contract.test.ts` |
| Stil / lint | `.editorconfig`, `mobile/eslint.config.mjs`, `server/eslint.config.mjs` | |
| Ölü kod denetimi | `mobile/knip.jsonc` (`npm run knip`) | Yalnız test/betik ucu → `@internal`; yarım kalmış özellik → `@beklemede <neden>` |
| Sürüm | `mobile/src/config/version.ts` → `npm run sync-version` | `package.json`/`app.json` buradan türer |
| Dal modeli | `master` tek ana dal | Eski dallar `archive/*` etiketlerinde |

## Önce Okunacak Dosyalar

- [ARCHITECTURE.md](ARCHITECTURE.md) — mimari, state, bildirim pipeline, build config
- [firestore.rules](firestore.rules) — veri modeli + erişim kontrolü
- [mobile/jest.config.js](mobile/jest.config.js) — test ortamı + coverage eşikleri
- [mobile/src/constants.ts](mobile/src/constants.ts) — `STORAGE_KEYS`, app-wide sabitler
- [mobile/index.ts](mobile/index.ts) — alarm background handler giriş noktası
- [mobile/.env.example](mobile/.env.example) — env şablonu + 90 günlük API key rotation runbook'u
- [mobile/app.json](mobile/app.json) — Expo plugin zinciri, permissions, intent filter'lar
- [mobile/src/utils/notifications/continuity.ts](mobile/src/utils/notifications/continuity.ts) — alarm zinciri: ana alarm TEK ATIMLIK, sonraki çalmayı kimin kurduğu burada yazıyor
- [mobile/scripts/](mobile/scripts/) — geliştirme helper scriptleri
- [docs/tasks/lessons.md](docs/tasks/lessons.md) — operasyonel dersler (büyük refactor öncesi mutlaka oku)
- [docs/tasks/todo.md](docs/tasks/todo.md) — sprint durumu + bekleyen P1/P2/P3 işler
- [docs/SORUN-COZUMLERI.md](docs/SORUN-COZUMLERI.md) — Metro cache + gradle timeout iş çözümleri

---

## Dikkat Edilecekler (Things That Bite)

1. **`npm test` vs `npx jest`** — global jest farklı versiyon. Her zaman `npm test` (lessons #2).
2. **Metro cache** — Her release build öncesi `gradlew clean` (SORUN-COZUMLERI §1). `build:release/aab/apk:split` script'leri artık `gradlew clean` ile başlar.
3. **Gradle %99 timeout** — APK hazır olabilir; direkt install (SORUN-COZUMLERI §2).
4. **`react-native-svg` in tests** — `__mocks__/react-native-svg.js`'e `moduleNameMapper` şart.
5. **Babel-jest parsing** — `react-native-svg`, `react-native-vision-camera` whitelist'te olmalı.
6. **Hooks after early return** — ESLint yakalar; runtime'da kırar (lessons #4).
7. **Stash drop yıkıcıdır** — `git stash pop` kullan veya `drop` öncesi SHA not al (lessons #1).
8. **Lock screen bildirim görünürlüğü** — Varsayılan `PUBLIC` (ilaç adı kilit ekranında görünür). "Hatırlatmalarda ilaç adını gizle" ayarı (`hideMedicineNameInReminders`) açıkken ad ve doz bildirim metnine HİÇ yazılmaz + `PRIVATE`. Yeni bir doz bildirimi eklerken adı `resolveShownMedicine` (`content.ts`) üzerinden al.
9. **API key rotation** — `.env` ASLA commit edilmez, `app.json` canonical config. 90 günde bir rotation (`.env.example` runbook).
10. **`subscription/*` yazma** — Client o koleksiyona yazamaz, backend'den geçmeli.
11. **CI regression scriptleri** — `test:settings`, `test:caregiver`, `test:critical` mobile package.json içinde tanımlı ve CI tarafından çalıştırılıyor.
12. **Alarm tek atımlık** — `scheduleMedicineNotification` yalnız bir SONRAKİ çalmayı kurar. Bir dozu çözümleyen ya da bildirimi iptal eden her yeni yol, sonraki çalmanın kurulduğundan emin olmalı (`ensureUpcomingAlarms`). Yeniden planlarken `true` değil kullanıcının `settings`'ini geçir. Ana alarmla birlikte sonraki 3 çalma `backup-…` kimliğiyle önceden kurulur (`backupAlarms.ts`); bunlar ana alarm iptal edilince silinir, yeniden kurulunca yeniden üretilir. Gece Modu içindeki doz için ayrıca `repeat-…` kimlikli yineleme bildirimleri kurulur (`nightRepeats.ts`); aynı "gölge" kuralına uyar. Ertelenen dozun yinelemeleri (`repeat-…-snooze-N`) ana alarmın değil ertelemenin gölgesidir. Dozu ertelemek için planlayıcıyı doğrudan çağırma, `stores/helpers/snoozeDose.ts` kullan.
13. **`expo prebuild` ÇALIŞTIRMA** — `mobile/android` elle yazılmış native kod içerir; prebuild onu ezer.
14. **Release imzası zorunlu** — `assembleRelease`/`bundleRelease` imza bilgisi (`release-keystore.properties` veya `RELEASE_*` env) yoksa AÇIKÇA başarısız olur; debug keystore'a sessiz düşme yok. Dağıtılmayan CI/e2e derlemesi için `-PallowDebugSigning=true` (ci.yml/e2e.yml'de kullanılır). Debug varyantı etkilenmez.
15. **İstemciye AI anahtarı konmaz** — `react-native-config` `.env`'i BuildConfig'e gömer; yapay zekâ anahtarı (`YUANYU_API_KEY`) yalnız sunucuda (Functions Secret Manager). `mobile/scripts/` içine anahtar gömme; `FIREBASE_API_KEY` env'den okunur.

---

## Çalışma Konvansiyonları

- **Stil:** 4-space indent, LF, UTF-8, Prettier + ESLint flat config (`.editorconfig`, `.prettierrc`, `eslint.config.mjs`). `unused-imports/no-unused-imports` ve `react-hooks/rules-of-hooks` = `error`.
- **Hook extraction (lessons #5):** refactor = kod hareketi, sıfır davranış değişimi. Store'a doğrudan mutasyon antipattern — bunun yerine `hooks/` altında hook ekle/genişlet.
- **Atomic commit:** sprint-based, her sprint = 1 commit, format: `Sprint N: ...`. `--no-verify` → `.claude/settings.local.json` allowlist.
- **Coverage disiplini:** eşik = `ölçülen - 5 puan` (sprint başına +5 headroom). Son ölçüm 2026-12-19: satır %52.9 → eşikler 36/41/47/47 (branches/functions/lines/statements). Detaylar → jest.config.js.
- **PR workflow:** tek ana dal `master`; özellik/düzeltme dalları kısa ömürlü, merge sonrası silinir. Eski dallar `archive/*` etiketlerinde. Template'ler → `docs/pull-requests/`.
- **Otomatik Operasyon Arşivleme (`docs/archive/`):** Her teknik işlem, geliştirme, hata düzeltmesi veya sürüm sonrasında `docs/archive/[version]_YYYY-MM-DD_HH-mm_[konu-basligi].md` formatında kalıcı arşiv kaydı oluşturulmalı ve `docs/archive/ARCHIVE_INDEX.md` kataloğu güncellenmelidir.

---

## Background Agent İzinleri

`.claude/settings.local.json` allowlist: `npm run *`, `npx jest *`, `git *` (sprint commit pattern'leri ile), `gh pr *`, `gh auth *`, tek cihaza `adb *` (`43cebdf1`), `gradlew assembleRelease`, `git -c core.hooksPath=/dev/null commit` escape hatch, GitHub API JSON için `python3 -c`.

Allowlist'i genişletirken komutları dar tut.