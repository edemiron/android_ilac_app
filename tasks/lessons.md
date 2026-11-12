# 🧠 Dersler (Lessons) — İlaç Hatırlatıcı v9 Yeniden Yazımı

> Kullanıcı düzeltmelerinden ve kapı döngülerinden çıkarılan kalıcı kurallar.

## 2026-09-11 — Faz 3 (Native + Alarm Motoru + Auth)

### Jest altyapısı (bu projenin ÖZEL ayarı: özel `jest.config.js`, haste YOK, plain babel-jest)
1. **`jest.mock` fabrikası out-of-scope değişken KULLANAMAZ** — yalnızca `mock*` önekli adlara izin var (sabit). Ancak TDZ/hoisting kaynaklı sürprizler yaşandı; KANONİK desen: mock'ları fabrikanın İÇİNDE `jest.fn()` ile kur, testte `jest.requireMock('<specifier>')` ile al. **AMA dikkat:** `moduleNameMapper` specifier'ı doğrudan `__mocks__/x.js` dosyasına eşliyorsa `jest.requireMock` **İKİNCİ BİR modül örneği** döndürür (import edilen mock'la aynı state'i paylaşMAZ) → bu durumda mock dosyasını **GÖRELİ YOL ile `require('/../../__mocks__/...')`** et (aynı registry key'i paylaşır).
2. **`jest.mock('react-native', factory)` bu ayarda ÇAPRAZ MODÜLDE YAKALANMIYOR** (test dosyası içindeki `require`'da görünür, `src/` içindeki modülde görünmez). Native köprüyü test etmek için üretimde-inert **test seam'i** eklendi: `__overrideAlarmModuleForTesting(mod | null)` — null = pasif. ADR-003 deseni.
3. **tip güvenli notifee mock erişimi:** `notifee.cancelNotification` gibi ad alanı üyeleri `unbound-method` lint'ini tetikler → `const nf = notifee as unknown as Record<string, jest.Mock>` + `nf['cancelNotification']` (bracket) kullan. `jest.mocked(x.method)` hem unbound-method hem unsafe-any üretir.
4. **`mock.calls[0]![1]` any'dir → no-unsafe-assignment tetikler.** Tuple'a cast et: `getTriggerCall(): [ConfigShape, TriggerShape]` yardımcısı yaz; `expect.any(Number)` içeren `toEqual` de unsafe sayılır → alan alan doğrula.

### ESLint (flat config)
5. **`/* eslint-env node */` flat config'te UYGULANMIYOR** (v10'da tamamen kalkacak) → `plugins/*.js` için `/* global require, console, module */` kullan.
6. `no-unsafe-*` kuralları `as unknown as X` kalıbıyla susturulur; `as X` any üzerinde `no-unnecessary-type-assertion` tetikler → hep `as unknown as`.

### Strict TS (exactOptionalPropertyTypes)
7. Notifee `Notification` opsiyonel alanlarına (`sound`, `vibrationPattern`, `fullScreenAction`) `undefined` YAZILAMAZ → koşullu spread: `...(cond ? { field: value } : {})`.
8. Doz/`number | undefined` vs `number | null` tip sınırlarında `?? null` ile normalize et; `| undefined` parametrelere izin yok.

### Native/CNG
9. Manifest merge çakışmaları: RN firebase messaging `default_notification_channel_id`'yi boş değerle ilan eder → kendi meta-data'na `tools:replace="android:value"` + manifest köküne `xmlns:tools` KOYMAZSA build kırılır.
10. Köprü↔Kotlin yöntem adlarını TEST ile kitle: isim uyuşmazlığı graceful fallback altında sessiz bir TypeError'a dönüşüyor (FSI iptali canlıda hiç çalışmazdı). `AlarmModule.kt`'deki gerçek `@ReactMethod` adını gösterip testi doğrula.
11. Gradle: `play-services-ads` (AdMob) gibi Kotlin 2.3 metadata'sı isteyen kütüphaneler Kotlin 2.1.20'de derlenmez → plan dışı bağımlılıkları tek-yığın kararıyla hizala, kulak misafiri bırakma.
12. `app.json` kök seviyesi eski `name`/`displayName` Expo 54'te uyarı verir → yalnız `expo.name`.

### Yanlış test varsayımları (kod değil, BEKLENTİ hatası)
13. Teste emoji YEDİRİP "üretici emoji üretmedi" diye doğrulama — kapı girdiyle test edilir; üreticiye temiz girdi ver (`buildSnoozeTitle('Parol', 2)`, ⏰'lü değil).
14. `jest.Mock.mockClear()` çağrı kayıtlarını siler ama `mockResolvedValueOnce` KALIR (silmez) — tersi varsayımına düşme.

## 2026-09-11 — Faz 4 (Veri & Senkron Çekirdeği)

### Zod v4 notları (kurulu sürüm 4.x)
15. **Zod v4 çıktı tipleri `exactOptionalPropertyTypes` ile ÇAKIŞIR:** `.optional()` alan çıktısı `T | undefined` üretir; hedef tip `field?: T` ile atanamaz. Çözüm: şema sonrası açık çıktı tipi cast'i → `schema as z.ZodType<MyDocType>` (lint no-unnecessary-type-assertion YALNIZCA buna takılmıyor; alan bazlı cast'lere takılıyor).
16. **`z.ZodTypeDef` namespace'i v4'te YOK** → generic parametre olarak kullanma; `z.ZodType<T>` yeterli (v4'te input hep unknown).
17. `z.iso.datetime({ offset: true })` kullan; saat dilimsiz yerel ve epoch-ms formatları için ayrı regex union kur.

### LWW / zaman damgaları — TESTLERİN YAKALADIĞI GERÇEK KUSUR
18. **ISO damgalarını ASLA sözcüksel karşılaştırma:** '+03:00' vs 'Z' biçimleri sözcüksel sırada zaman sırasına UYMAZ → LWW yanlış tarafı kazandırır. Kural: `src/utils/compareIso` (Date.parse öncelikli, çözülemezse sözcüksel) HER LWW noktasında (store adoptRemote, syncManager upload/adopt, log versiyon) kullanılır; tombstone değerleri DTO sınırında UTC-Z kanonikleştirilir.

### Jest/TS küçük tuzaklar
19. Test adında Türkçe KESME İŞARETİ (örn. batch'e) string delimiter'ı kırar → babel parse hatası; kesme işaretsiz veya çift tırnak kullan.
20. `no-unnecessary-type-assertion` ile typecheck çelişirse (zod v4 gibi), ara tip cast yerine ŞEMA seviyesinde tek `as z.ZodType<T>` cast kullan.
21. zustand vanilla `createStore<T>()(fn)` fabrikası React'sız test edilebilir; store ref'ini fabrika sonundan sonra ata, aksiyonlar içinde `storeRef` deseniyle kullan.
22. Test beklentisinde sabit ISO yazma — `new Date('...').toISOString()` kullan ('.000Z' sürprizi).

### Yapısal kusur sınıfı kapanış desenleri (tekrar kullan)
23. **Y1:** bulut arayüzünde silme YALNIZ `putMedicineTombstone(id, deletedAt)` → negatif test: `expect(Reflect.has(repo, 'deleteMedicine')).toBe(false)`.
24. **Y2:** indirme penceresi (`fetchMedicineLogsSince`) ile yükleme tarafı AYRI; yüklemede yaş filtresi YOK, silme/budama fonksiyonu ÜRETİLMEZ.
25. **K5:** outbox yükleri enqueue anında DTO'ya eşlenip DONDURULUR; teslimde Zod kapısı; aynı id+kind idempotent TEK giriş (missed→taken aynı doküman — STORE-02 ile STORE-16 harmonisi, kuyrukta 2 giriş DEĞİL).

## 2026-09-11 — Faz 6 (Bulut Depo & Kurallar)

### RN Firebase köprüsünün gerçek yüzeyi (v23.8.6)
26. **`Query.select()` YOKTUR** — typings'te de runtime'da da. İzdüşüm isteyen port sözleşmelerini köprüye yazmadan önce `node_modules/@react-native-firebase/firestore/lib/` typings'ini OKU (FirestoreQueryModifiers'ın alan listesi net). Çözüm deseni: port sözleşmesi korunur, adapter veriyi indirir, izdüşüm TARAFIMIZDA uygulanır + ADR'de maliyet dürüst kaydedilir.
27. v23 API nüansları: `DocumentSnapshot.exists` bir METOD (`exists()`); `FieldPath.documentId()` ve `FieldValue.delete()` statikleri default export (`firestore.FieldPath.documentId()`) üzerinden — named import gerekmez; `FirebaseFirestoreTypes` yalnız tip namespace'i (`import type`).

### Taksonomi & tuzaklar
28. **Çağıran sözleşme hataları bulut taksonomisine SOKULMAZ:** hata sarmalayıcı (wrapper) yazılıyorsa `RangeError` (ör. batch 501, SYNC-05) ve zaten tipli `Cloud*` hataları passthrough listesinde olmalı — aksi halde testler `RangeError` yerine `CloudServerError` alır (test bunu yakaladı).
29. **Var olan yapılandırmayı Write ile ezme riski:** `firebase.json` gibi mevcut dosyaları yeniden yazarken önce `git show HEAD:dosya` ile eski halini OKU — emulator/functions blokları sessizce kayboldu, ayrı düzeltme commit'i gerekti. Kural: küçük değişiklik Edit ile.
30. Kural `list` yazarken **query-hizalama ZORUNLU:** `request.query.where.<alan> == request.auth.uid` deseni; `resource.data` kullanan list kuralları Firestore'da çalışmaz (yalnız get'te geçerli).
31. Yapısal contract testlerinde `indexOf + slice(N)` kırılgandır: yorum satırları bloğu uzatınca sabit N aşar → slice için alt blok ayıklayan yardımcı yaz ya da N'yi cömert tut.
32. Jest sahte port: `calls.push` kayıtları `exactOptionalPropertyTypes` altında opsiyonel alanlı literal üretemez → koşullu obje kur (`x === undefined ? {...} : {...}` kalıbı).
33. Test `new () => Error` ctor tipi parametreli sınıflarda patlar → `interface ErrorClass { new (...args: never[]): object; readonly name?: string }` + `toBeInstanceOf` kalıbı.