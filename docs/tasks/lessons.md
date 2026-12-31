# Öğrenilen Dersler

**Son güncelleme:** 2026-06-25

---

## 1. Kayıp Dosyalar — Stash Drop Sonrası
**Sorun:** Önceki oturumda `git stash drop` modified dosyaları yanlışlıkla sildi. PR #1'e dahil ettiğimiz `authValidation.ts` ve `tasks/*.md` kayıp olmuştu.

**Öğrenme:** `git stash drop` modified dosyaları working tree'den kaldırır. Modified (uncommitted) dosyalar **staged olmasa bile** stash'e alınabilir — ama drop geri alınamaz. **Pratik kural:** `git stash drop` yerine `git stash pop` (stash listesinde tut) veya `git stash clear` (silinen de stash'te kalır bir süre).

**Çözüm:** Bu sprint'te kayıp dosyaları yeniden oluşturduk (`authValidation.ts`, `defaultSettings.ts`, `diagnosticTelemetry.ts`, `alarmNavigation.ts`, `settingsStorage.ts`, `localMedicineImage.ts`).

---

## 2. Jest Test Ortamı — `npx jest` vs `npm test`
**Sorun:** `npx jest` global jest@30.4.1 kullanır, `npm test` local jest'i. Farklı sonuçlar verir.

**Öğrenme:** Test çalıştırırken **her zaman `npm test`** kullan, `npx jest`'ten kaçın. `npx jest` cached global binary'yi kullanır, bu da yanlış sonuçlar verebilir.

---

## 3. ESLint `--fix` Yan Etkileri
**Sorun:** `npm run lint:fix` birçok dosyada otomatik düzeltme yaptı, bazı dosyalarda gereksiz değişiklikler.

**Öğrenme:** `--fix` ile değişen her dosyayı **önce git diff ile incele**, sonra stage et. Aksi halde gereksiz değişiklikler commit'lere girer.

---

## 4. React Hooks Sıralaması (rules-of-hooks)
**Sorun:** `BarcodeScannerScreen.tsx`'te `useMemo` erken return'den SONRA çağrılıyordu → runtime hata riski.

**Çözüm:** Tüm hook çağrıları erken return'lerden ÖNCE olmalı. Component baştan sona düz, sonra koşullu return.

**Öğrenme:** ESLint `react-hooks/rules-of-hooks` kuralı bu hatayı yakalar. Production'da sorun çıkmasa bile, React'in render sayısı değişirse runtime hata verir.

---

## 5. Refactor Stratejisi: Hook Extraction
**Prensip:** Her refactor'de **davranış değiştirme yasağı**. Kod aynen taşınır, sadece yer değişir.

**Başarılı Sprint 2 örneği:** 4 hook çıkartıldı, 0 test regression, 0 lint hata. Davranış birebir korundu.

**Başarısız Sprint 1.7 örneği:** Kayıp utils fonksiyonları nedeniyle bazı testler skip edildi. Bu **teknik borç** — Sprint 4'te düzeltilecek.

---

## 6. Kayıp Fonksiyonlar — Repository Cleanup
**Sorun:** Önceki oturumda `notifications.ts`'ten kaybolan `isAlarmHandled`, `cleanupOrphanNotifications`, `cancelAllNotifications` fonksiyonları. App.tsx bunları import ediyordu ama yoktu.

**Öğrenme:** Bir dosya "kullanılıyor görünüyor ama hata vermiyor" → eksik fonksiyon işareti. TypeScript hata olarak görünmediği için `npm run typecheck`'te fark edilmedi, sadece runtime'da ortaya çıkıyor.

**Önlem:** Her sprint'te `git log --diff-filter=D --name-only` ile silinen dosyaları kontrol et. Sprint 4'te bu fonksiyonları geri ekleyeceğiz.

---

## 7. Test Coverage — Eşik Yükseltme Stratejisi
**Sorun:** Eşik %15-20 idi (anlamsız). %65'e çıkarmak istiyoruz ama her artış mevcut testleri geçersiz kılabilir.

**Çözüm:** Eşiği mevcut coverage'nin biraz altında tut, sonra **yeni testler ekleyerek** eşiği yukarı çek. Bu sprint'te threshold 40/40/38/28'e çıkarıldı — mevcut coverage 44/44/41/32 olduğu için geçiyor.

**Pratik kural:** Threshold = `current - 5%`. Her sprint'te +5 puan.

---

## 8. Build & CI Stratejisi
**Mevcut:** CI sadece lint + typecheck + test çalıştırıyor. Build job yok, E2E workflow silinmiş.

**Önerilen:** Her PR'da en az `gradle assembleDebug` çalıştır (release build için artifact upload). Bu büyük yapısal değişiklikleri merge öncesi yakalar.

---

## 9. Kullanıcı Onayı Stratejisi
**Kullanıcı talebi:** "Tam otonom" mod.

**Pratik gerçek:** 16 sprint × 3-5 saat = 45-75 saat. Tek oturumda tamamlanamaz. Sprint bazlı commit + checkpoint en iyi yöntem.

**Öğrenme:** Büyük görevlerde scope netleştirmek için **erken sor**. "Hepsini yap" demek yerine **P0+P1** seçimi daha gerçekçi ve verimli.

---

## 10. Test Stabilitesi — Mock Tutarlılığı
**Sorun:** Birçok test mock hataları (NativeModules, jest.requireActual, babel parsing). Farklı testler farklı mock pattern'leri gerektiriyor.

**Çözüm:** 
- `jest.setup.js`'te global mock'lar (AsyncStorage, Notifee, SecureStore, vs.)
- Test dosyalarında local mock'lar (RN, jest.requireMock factory)
- **Tutarlılık:** Default mock'lar için `__esModule: true` + `default` objesi

**Öğrenme:** Mock yazarken `import X from 'pkg'` (default) vs `import { x } from 'pkg'` (named) farkını gözet. Babel esModuleInterop `default`'a erişir.

---

## 11. Uygulanan Kurallar

1. **Scope netleştirme** — 16 sprint istendi, gerçekte P0+P1 (7 sprint) yapılabilir
2. **Davranış değiştirme yasağı** — Refactor'de kod aynen taşınır
3. **Test doğrulaması** — Her sprint'te `npm test` baseline'ın altına düşmemeli
4. **TypeScript hata sayacı** — `npx tsc --noEmit` hata sayısı izlenir
5. **Atomic commit** — Her sprint 1 commit, geri alınabilir
6. **Sprint bazlı rapor** — Her sprint sonunda kısa durum özeti
7. **Kayıp dosya kontrolü** — `git log --diff-filter=D` ile silinen dosyalar izlenir

---

## 11. Tek Atımlık Alarm — Zinciri Kim Sürdürüyor? (2026-11-12)
**Sorun:** Ana doz alarmı yalnız bir sonraki çalmayı kurar. Ertesi günün alarmı yalnız AlarmScreen al/atla, soğuk açılış ve boot yollarında kuruluyordu; bildirimdeki "Aldım", yanıtsız kalan alarm ve kaydırılan bildirim kurmuyordu. Hasta ilk günden sonra alarm almıyordu.

**Öğrenme:** Bir dozu çözümleyen ya da bildirimi iptal eden HER yol "sonraki çalma kuruldu mu?" sorusunu cevaplamalı. Kurulum iptalden SONRA zincirlenmeli; `await` edilmeyen bir iptal, yeni kurulan alarmı düşürür.

**Pratik kural:** Yeni bir çözümleme/iptal yolu eklerken `ensureUpcomingAlarms` çağır; `scheduleMedicineNotification`'a `true` değil kullanıcının `settings`'ini geçir.

---

## 12. Kaydı Yazan ile Okuyan Aynı Yere Bakmalı (2026-11-12)
**Sorun:** PIN oluşturma store'u güncelliyor ama kilit kapısının okuduğu `@security_settings` kaydını yazmıyordu. Ekranda "Güvenlik: açık" görünüyor, uygulama PIN sormadan açılıyordu.

**Öğrenme:** Bir ayarın iki kopyası varsa (store + ayrı kalıcı kayıt) her yazma yolu ikisini de güncellemeli; okuyan taraf "kayıt yok" durumunu güvenli tarafa (kapalı) yorumlamalı.

---

## 13. Uydurma Veri, Boş Ekrandan Kötüdür (2026-11-12)
**Sorun:** Nöbetçi eczane ekranı elle yazılmış ve GPS konumundan üretilmiş sahte eczaneleri "nöbetçi" diye gösteriyordu; kaçırılan doz penceresi genel bir kuralla "al/atla" diyordu; etkileşim kontrolü hata verdiğinde yeşil "etkileşim yok" çıkıyordu.

**Öğrenme:** Sağlık uygulamasında doğrulanamayan veri gösterilmez, tıbbi karar verilmez, "kontrol edemedim" ile "sorun yok" aynı renkle gösterilmez.

---

## 14. `JSON.stringify` ile Eşitlik Karşılaştırması Yapma (2026-11-12)
**Sorun:** "Sadece değişeni yaz" kontrolü `JSON.stringify(cloud) !== JSON.stringify(local)` idi; Timestamp/ISO farkı ve alan sırası yüzünden hiç eşit çıkmıyor, her senkron her şeyi yeniden yazıp bayat cihazın veriyi ezmesine yol açıyordu.

**Pratik kural:** Bulut-yerel karşılaştırması için `services/cloudWriteDecision.ts` kullan.

---

## 15. Android'de Zeminsiz View Sonradan Renk Alınca Köşesi Kayboluyor (2026-12-26)
**Sorun:** Alt çubuk ve sekmedeki "dolu göz" ilk çizimde yuvarlak, seçim değişince köşeli kareydi. React Native, zemini olmayan `View`'u ağaçtan çıkarıyor (view flattening); sonradan `backgroundColor` alınca yeni görünüm `borderRadius`'suz kuruluyor. Zemine `transparent` vermek yetmiyor.

**Pratik kural:** Zemini duruma göre var/yok olan yuvarlak bir `View`'a `collapsable={false}` ver. Jest bunu yakalamaz; seçimi değiştirip cihazda bak.

---

## 16. Klavye Boşluğunu Tek Yer Versin (2026-12-26)
**Sorun:** `ModalSheet` klavye payını kendisi verirken içindeki form da `marginBottom: keyboardHeight` ekliyordu; form klavyenin iki katı yukarı itiliyordu.

**Pratik kural:** `statusBarTranslucent` pencere klavyeyle küçülmez; payı yalnız `ModalSheet` verir. İçine konan form klavye yüksekliği dinlemez, kendi `KeyboardAvoidingView`'unu kurmaz.

---

## 17. "Şu Anki Değer" Yazan Satır Gerçek Durumdan Beslenmeli (2026-12-26)
**Sorun:** Profil kartı giriş yapmamış misafire de "bulut eşitlemesi açık" diyordu; ses listesinde geçerli düzey (%80) seçenekler arasında olmadığı için hiçbir satır seçili görünmüyordu.

**Pratik kural:** Değer gösteren satırı sabit metinle doldurma; durumu okuyup yaz. Seçenek listesine varsayılan değeri mutlaka koy ve "tam bir seçenek seçili" diye test et.

---

## 18. Bilinmeyen Klinik Bilgiye Varsayılan Yazma (2026-12-26)
**Sorun:** Ekran, talimatı boş ya da `any_time` olan ilaca `|| 'Yemekten Sonra'` yazıyordu. Kullanıcı hiç seçmediği bir talimatı uygulama öneriyormuş gibi görüyordu.

**Pratik kural:** Talimat, doz ve süre gibi klinik alanlarda eksik değeri tahminle doldurma; ya kayıtlı değeri yaz (`getInstructionDisplay`) ya da hiç gösterme. `|| '<klinik metin>'` kalıbını incelemede ara.

## 19. Sözcük Listesine Dayanan Kuralı Gerçek Adlarla Sına (2026-12-27)
**Sorun:** E-reçete ayrıştırıcısında elle yazılan 380 test geçerken yeni bir kural yüzlerce gerçek adı sessizce birleştiriyor, bir başkası `ALDACTONE`'u fiil sanıp siliyordu.

**Pratik kural:** İlaç adı tanıyan ya da eleyen her kuralı `titck_medicines.json` ile eski ve yeni kodda karşılaştır; "sessiz hata" sayısı artıyorsa kural yanlıştır. Metinden bir şey silen kuralda ön ek (`al\w*`) değil tam sözcük kullan. Kişi adı ile ilaç adı ayırt edilemiyorsa silme, kullanıcıya sor (`Hasta: PAROL`).

---

## 20. Yayından Önce Canlıdaki Kodun Hangi Commit Olduğunu Bul (2026-12-24)
**Sorun:** Dört sunucu işlevi, farkın yalnız kanal adları olduğu varsayılarak yayınlandı; canlıda ise 2026-09-06 kodu vardı ve aradaki SOS/bakıcı değişiklikleri de incelenmeden canlıya gitti.

**Pratik kural:** Farkı son commit ile değil, canlıdaki sürümle al. Yöntem: [yayın kaydı](../archive/v2.5.1_2026-12-24_12-24_sos-ve-bakici-islevleri-yayini.md).

---

## 21. Tam Ekran Bildirimini Susturma, Görünmeden Devralma (2026-12-24)
**Sorun:** Kilitli telefonda doz alarmı bazen kilidin arkasında kalıyordu. Taşıyıcı bildirimdeki `setSilent(true)` tam ekranı tamamen kapatıyordu; AlarmScreen de görünmeden bildirimleri iptal edip ses servisini durduruyordu. İlk teşhis yalnız zamanlamaya bakıp nedeni eksik buldu.

**Pratik kural:** Tam ekran bildirimini susturmak için kanalı sessiz yap, `setSilent` kullanma. Ekran görünmeden (`useAlarmHandover`) native alarmın hiçbir parçasını kapatma. Tam ekran açılmıyorsa tahmin etme, SystemUI'nin kararını oku: `adb shell dumpsys activity service com.android.systemui/.SystemUIService NotifInterruptLog`.

---

## 22. Ayrıştırılmış Değeri Yeniden Tahmin Etme, Kaynağını Taşı (2026-12-27)
**Sorun:** Katalogdaki doz ve form ekrana giderken addan yeniden tahmin ediliyor, "10/160/25 MG" kırpılıyor, "çiğneme" iğne oluyordu. İlk düzeltme her geçerli formu kesin saydı; bu kez de Firebase'in `other` yer tutucusu addaki "TABLET"i ezdi.

**Pratik kural:** Bir değerin kesin mi tahmin mi olduğunu değerin kendisinden anlamaya çalışma; kaydın nereden geldiğini taşı (`fromCatalogue`). Kısa kalıpları kelime sınırıyla yaz ve yeni kuralı listenin tamamında eski/yeni farkına bakarak dene.

---

## 23. Tipteki Listeyi Elle Kopyalama (2026-12-27)
**Sorun:** `MedicineForm` tipine `inhaler` eklenirken ekran seçicileri ve yedek şeması ayrı ayrı elle yazılmış listelerdi. Seçicide form eksik kaldı; şemada eksik kalan tek form, inhaler kullananın bütün yedeğini reddettirdi. Hiçbir araç uyarmadı.

**Pratik kural:** Bir birleşim tipinin bütün değerlerini gezen liste `Record<Tip, …>` olsun; eksik değer `tsc` hatası verir. Zod şemasını ve testlerdeki beklenen listeyi de oradan türet. Yeni değer eklerken `git grep "'<var olan değer>'"` ile kopyaları ara.

---

## 24. Kısa Süren Ekran Sızıntısını Kayıtla Ara (2026-12-28)
**Sorun:** PIN katmanı alarm için kalkınca birim testleri ve ekran görüntüsü temizdi. Ekran kaydı, Android alarm ekranını yerleştirene kadar ana ekrandaki ilaçların ~280 ms göründüğünü gösterdi.

**Pratik kural:** Bir örtüyü kaldıran ya da ekran değiştiren güvenlik işini `screenrecord` ile kaydet, sahne değişen karelere tek tek bak. Örtüyü zamanlamaya değil ekranın kendisine bağla.

---

## 25. Kurulu Paketi `virtual` Taklit Etme (2026-12-28)
**Sorun:** `cloudConsentGate.test.ts` kurulu olan `@react-native-firebase/messaging`'i `{ virtual: true }` ile taklit ediyordu. Jest modül kimliğini bu bilgi olmadan önbelleğe aldığı için aynı işlemde sonra koşan `caregiverNotificationFormat` gerçek paketi yükleyip düştü; tek başına geçiyordu.

**Pratik kural:** `virtual: true` yalnız kurulu olmayan modül içindir. Tek başına geçip tam koşuda düşen testi "rastgele" sayma; şüpheli testle aynı işlemde (`--runInBand`), ondan sonra koş.

---

## 26. Erişilebilirliği Birim Testiyle Bitirme, TalkBack'le Dene (2026-12-28)
**Sorun:** `importantForAccessibility="no-hide-descendants"` birim testini geçti, ama emülatörde `uiautomator dump` kilit altındaki ekranı listelemeye devam etti: bazı hizmetler okunmaz işaretli ögeleri de ister. Android yalnız çizilmeyen ögeyi görünmez sayar.

**Pratik kural:** İçeriği ekran okuyucudan saklarken hem varsayılan hem `--compressed` dökümüne bak ve TalkBack ile gez. TalkBack'i yalnız gerçek dokunma olayları (`/dev/input`) sürer; `adb shell input` süzgeci atlar.

---

## 27. Tasarıma Başlamadan Öteki Dallara Bak (2026-12-29)
**Sorun:** Kutu tasarımı onaylandıktan sonra, başka bir oturumda aynı ekranların Material 3 ile yeniden yazıldığı ortaya çıktı.

**Pratik kural:** Ekran yenilemeden önce `git worktree list` ve son dallara bak. Aynı ekrana dokunan dal varsa hangisinin kalacağını kod yazmadan sor.

---

## 28. Etkinin Bağımlılık Listesi Gizli Sözleşme Olabilir (2026-12-29)
**Sorun:** Bugün ekranını yeniden yazarken bir `useEffect`in bağımlılıkları "gereksiz" diye silindi. Oysa ana ekran widget'ını yenileyen tek yer orasıydı.

**Pratik kural:** Bir etkiyi sadeleştirmeden önce çağırdığı işlevi depoda ara. Başka çağıran yoksa ne zaman çalıştığını testle sabitle (`useForegroundSync.test.tsx`).

---

## 29. Kapatılmayan Pencereyi Alarm Saatine Kadar Bekleterek Dene (2026-12-29)
**Sorun:** "Ertelendi" penceresi "Tamam" denmeden bırakılınca, 15 dakika sonra çalan alarmın düğmelerini örtüyordu. Birim testleri bunu göstermedi; emülatörde saat ileri alınınca çıktı.

**Pratik kural:** Alarm kuran her akışı cihazda alarm çalana kadar sür. Ekranda zaten yazan sonucu pencereyle tekrarlama, ekran okuyucuya duyur.

---

## 30. Uzun Basma İşleyicisini Basma Sürerken Kaldırma (2026-12-29)
**Sorun:** İlaçlarım'da uzun basmak seçim modunu açıyor, ama basılan ilaç seçilmemiş kalıyordu. Seçim açılınca satır yeniden çiziliyor ve `onLongPress` `undefined` oluyordu. React Native parmak kalkarken uzun basma işleyicisi görmeyince `onPress`i de çağırıyor, seçim geri alınıyordu. Birim testi `longPress` olayını tek başına gönderdiği için bunu göstermedi.

**Pratik kural:** Bir dokunma sürerken değişebilen `onLongPress`i koşula bağlama; hep tanımlı bırak, içinde ayrım yap. Uzun basmayla başlayan her akışı cihazda gerçek dokunmayla dene.

---

## 31. "Kanıtsız" Diye Elenen Bulguyu Cihazda Dene (2026-12-29)
**Sorun:** İlaçlarım incelemesinde denetçiler iki erişilebilirlik bulgusunu "TalkBack denemesi yok" diye eledi. Emülatörde deneyince ikisi de gerçek çıktı: seçim modunun açılması ve arama sonucu hiç okunmuyordu. `accessibilityLiveRegion` boş sonuç metnini söylemeye yetmemişti.

**Pratik kural:** Eleme gerekçesi "kanıt yok" ise bulguyu kapatma, dene. TalkBack'in söylediği, ayarlarındaki `pref_log_level` 2 yapılınca `logcat`te `Speaking fragment text="…"` satırında görünür.

---

## 32. Çakışmasız Birleşme Uyumlu Birleşme Değildir (2026-12-29)
**Sorun:** "Geri al" ve gece yinelemeleri iki ayrı dalda yazıldı. Git kodda hiç çakışma göstermedi, bütün testler geçti; ama geri alma yinelemeleri bilmediği için geri alınan doz o gece susuyordu.

**Pratik kural:** Birleştirmeden sonra "bir dalın eklediği bildirimi ya da kaydı öbür dalın iptal, geri alma ve yeniden kurma yolları tanıyor mu?" diye bak. İkisini birlikte kullanan bir test yaz.

## 33. Geçmişi Şimdiki Plandan Üretme (2026-12-29)
**Sorun:** Takvim geçmiş günleri şimdiki hatırlatma saatlerinden hesaplıyordu: saati değişen ilacın alınmış dozu kayboluyordu. Kayıtlardan okumaya geçince bu kez ters hata çıktı: sonradan eklenen saat eski günlere "İşaretlenmedi" diye yazıldı. Kayıt yokken PDF'e de %100 gidiyordu.

**Pratik kural:** Geçmiş gün kayıttan okunur. Kaydı olmayan bir şeyi göstermeden önce "o gün var olduğunu nereden biliyorum?" diye sor; kanıt yoksa yazma. Veri yoksa oran da yoktur: 0 ya da 100 değil `null` döndür. `updatedAt`e güvenmeden önce o alanı değiştiren bütün yollara bak (uyku düzeni ayarı saatleri kaydırıp damgayı yenilemiyor).

## 34. Metin Kutusu Doğruysa Yazı da Doğru Sanma (2026-12-30)
**Sorun:** Yazı boyutu düzeltmesi emülatörde `uiautomator` kutularıyla ölçüldü. 2.0'dan 1.0'a dönüşte bütün kutular soğuk açılışla aynı çıktı, ama yazılar hâlâ 2.0 boyutunda çiziliyordu. Yalnız ekran görüntüsü gösterdi; altında ikinci bir neden vardı.

**Pratik kural:** Yerleşim ölçümünün yanında her durumun ekran görüntüsüne de bak. Bir ayarın değişimini tek yönde değil, gidip dönerek ve en az iki kez dene: React Native'in süreç boyunca sakladığı değerler ilk değişimde doğru, ikincisinde bayat olabiliyor.

---

## 35. Süreç Yaşarken Ekran Ağacı Ölebilir (2026-12-30)
**Sorun:** Yazı boyutu değişince Android Activity'yi yeniden kuruyor: modül değişkenleri ve store yaşıyor, React ağacı ve gezinme durumu gidiyor. Çalan alarm kapanıyor, ertelenmiş alarm ise intent'te kalan eski bağlantıyla geri geliyordu. Öndeyken "çalışıyor" görünmesi yalnız o bağlantının şans eseri doğru olmasındandı.

**Pratik kural:** Kaybolmaması gereken bir ekranın açık olduğunu intent'ten ya da bağlantıdan çıkarma; ekran kendi kaydını tutsun. "Ekran kapandı" ile "ağaç söküldü"yü ayır: `beforeRemove` yalnız ilkinde gelir, effect temizliği ikisinde de çalışır, Activity'yi bitiren geri tuşunda ise `beforeRemove` gelmez.

---

## 36. Testteki Gezinme Ağacı Gerçeğiyle Aynı Biçimde Olsun (2027-01-01)
**Sorun:** Yarım kalan formu geri açan kodun 10 testi geçti, cihazda çalışmadı. `navigationRef.dispatch(state => …)` kök yığını değil odaktaki en içteki gezgini (alt sekmeler) veriyor ve `reset` sessizce reddediliyor. Testte `Main` sekmesiz düz bir ekrandı. Ayrıca bazı testler sökülen ağaçtan kalan değişkene baktığı için boşuna geçiyordu.

**Pratik kural:** Gezinme testinde iç içe gezginleri uygulamadaki gibi kur. `navigationRef` ile kök durumu değiştirirken `getRootState()` ve `target` kullan. "Yeniden kurulum" testinde eski ağacın tuttuğu değişkenleri sıfırla. Yeniden kurulan ekranı testle bitmiş sayma, release APK'da bir kez dene.
