# Proje TODO ve Sprint Durumu

**Son güncelleme:** 2027-01-01

## ✅ 2027-01-01 Yazı boyutu değişince yarım kalan ilaç formu siliniyordu
- [x] Form kendi kaydını bellekte tutuyor, ekran yeniden kurulunca geri açılıyor. Kaydedilen ya da vazgeçilen form geri gelmiyor.
- [x] Emülatörde ekleme, düzenleme, kaydetme, vazgeçme, uygulama kilidi ve çalan alarm. Tam test (5.790), tip, lint ve Android Lint.
- [x] **Cihaz:** Note8'de form taslağı, yazı boyutu ve ekran boyutu (2027-01-01).
- [ ] **Ayrı kusur (eskiden beri):** form açıkken çalan alarm kapatılınca form da gidiyor; alarm ekranı yığını yalnız `Main`e sıfırlıyor.
- [ ] Dene: barkod taranınca var olan forma mı dönülüyor, üstüne ikinci form mu açılıyor?
- Kayıt: [`docs/archive/v2.5.1_2027-01-01_02-00_yarim-ilac-formu-korunuyor.md`](../archive/v2.5.1_2027-01-01_02-00_yarim-ilac-formu-korunuyor.md)

## ✅ 2027-01-01 Saat dilimi değişince alarmlar eski dilimde kalıyordu
- [x] Düzeltildi: JS motorunun saat dilimi önbelleği, alarmlar yeniden kurulmadan önce sıfırlanıyor.
- [x] **Cihaz:** Note8'de uygulama açıkken dilim değişince uygulamanın saati de değişti (2027-01-01).
- [ ] **Cihaz:** kayıtlı bir ilaçla alarmın yeni dilimin saatine kurulduğunu telefonda gör.
- [ ] **Karar (eczacı ya da hekim):** dilim ileri atlayınca arada kalan doz çalmıyor, "Kaçtı" yazılıyor. Yolculukta doz aralığı nasıl korunsun?
- [ ] React Native saat dilimini kendisi bildirince `HermesTimezone.kt` ve `jni` klasörü silinsin.
- Kayıt: [`docs/archive/v2.5.1_2027-01-01_01-08_saat-dilimi-degisince-alarmlar.md`](../archive/v2.5.1_2027-01-01_01-08_saat-dilimi-degisince-alarmlar.md)

## ✅ 2027-01-01 Arka plan görevinin bittiği duyulmuyordu
- [x] İncelendi: React Native 0.81.5 yeni mimaride `HeadlessJsTaskSupport` modülünü kaydetmiyor. Alarmlar saniyeler içinde kuruluyor, ama hizmet ve işlemci kilidi 1-2 dakika açık kalıyor.
- [x] Düzeltildi: bitiş yedek modülle duyuruluyor, hizmet yalnız kendi görevlerini bekliyor, uygulama açılırken gelen görev düşmüyor. Hizmet 1-2 dakika yerine en çok 9 saniyede kapandı; bildirimden "Aldım" ve widget emülatörde doğru.
- [x] **Cihaz:** Note8'de hizmet güncelleme sonrası 2 saniyede kapandı (2027-01-01).
- [x] Uygulama açıkken saat dilimi değişirse alarmlar eski dilimin saatinde kalıyordu (üstteki bölüm).
- [ ] React Native 0.86'ya geçince `HeadlessTaskFinishModule.kt` silinsin (sözleşme testi haber verir).
- Düzeltme kaydı: [`docs/archive/v2.5.1_2027-01-01_00-01_arka-plan-gorevi-bitisi-duzeltildi.md`](../archive/v2.5.1_2027-01-01_00-01_arka-plan-gorevi-bitisi-duzeltildi.md)
- Kayıt: [`docs/archive/v2.5.1_2026-12-31_23-25_arka-plan-gorevi-bitisi-duyulmuyor.md`](../archive/v2.5.1_2026-12-31_23-25_arka-plan-gorevi-bitisi-duyulmuyor.md)

## ✅ 2026-12-30 Yazı boyutu uygulama açıkken değişince kırpılma
- [x] Neden: React Native 0.81'in ölçü önbelleği yazı ölçeğini bilmiyor, çizim ölçeği de süreç başında takılı kalıyor. İkisi native tarafta düzeltildi.
- [x] Emülatörde 1.0 → 2.0 → 1.0, çalan alarm (kilitli telefon dahil), uygulama kilidi, SOS penceresi. Tam test (5.759), Kotlin (54), tip ve lint.
- [x] **Cihaz:** Note8'de imzalı APK ile yazı boyutu ve ekran boyutu uygulama açıkken değişti, kırpılma yok (2027-01-01).
- [x] Aynı anda görülen alarm ve form kayıpları ayrı bölümlerde düzeltildi.
- Kayıt: [`docs/archive/v2.5.1_2026-12-30_02-55_yazi-boyutu-acikken-degisince-kirpilma.md`](../archive/v2.5.1_2026-12-30_02-55_yazi-boyutu-acikken-degisince-kirpilma.md)

## ✅ 2026-12-30 Alarm çalarken yazı boyutu değişince alarm ekranı kapanıyordu
- [x] Neden: React ağacı yeniden kurulunca alarmın açılacağına intent'te kalan bağlantı karar veriyordu. Artık ekranın kendi kaydı veriyor.
- [x] Aynı nedenden ertelenmiş alarmın geri gelmesi de düzeldi.
- [x] Emülatörde kilitli telefon, uygulama kilidi, soğuk açılış, erteleme, bildirim, widget ve geri tuşu. Tam test (5.774), tip ve lint.
- [ ] **Cihaz:** release APK'da alarm çalarken HOME, yazı boyutu değişimi ve dönüş.
- Kayıt: [`docs/archive/v2.5.1_2026-12-30_19-56_alarm-yeniden-kurulan-ekranda-kapaniyordu.md`](../archive/v2.5.1_2026-12-30_19-56_alarm-yeniden-kurulan-ekranda-kapaniyordu.md)

## ✅ 2026-12-30 Stok düzeltmesi "Kutu" ekranlarına uyarlandı
- [x] "2 tablet" dozunda stok 2 düşüyor, "Geri al" aynı adedi geri koyuyor; ondalık stok Bugün ve İlaçlarım'da dile göre yazılıyor.
- [x] Tam test (5.757 geçti), tip, lint ve ölü kod denetimi.
- [x] İkisini birlikte içeren imzalı release APK derlendi, emülatörde açılış, stok, "Geri al" ve alarm denendi ([kayıt](../archive/v2.5.1_2026-12-30_01-53_kutu-ve-stok-release-apk.md)).
- [ ] **Cihaz:** bu APK'yı asıl telefona (`43cebdf1`) kurup dene. Galaxy Note8'e 2026-12-31'de kuruldu, yalnız açılışı görüldü; önce saati düzelmeli.
- [ ] Bakıcının ilaç listesinde "Kalan stok" hiç görünmüyor: ekran `med.stock` okuyor, kayıttaki ad `stockCount`.
- Kayıt: [`docs/archive/v2.5.1_2026-12-30_01-33_stok-duzeltmesi-kutuya-uyarlandi.md`](../archive/v2.5.1_2026-12-30_01-33_stok-duzeltmesi-kutuya-uyarlandi.md)

## ✅ 2026-12-30 "Kutu" dalı master'a alındı
- [x] Bugün, İlaçlarım, Takvim ve "Geri al" yerel `master`da; çakışma yok, içerik dalda test edilen kodla aynı.
- [x] Stok düzeltmesi (`claude/amazing-stonebraker-dd1211`) Kutu ekranlarına uyarlanıp alındı (üstteki bölüm).
- Kayıt: [`docs/archive/v2.5.1_2026-12-30_01-18_kutu-dali-master-birlesimi.md`](../archive/v2.5.1_2026-12-30_01-18_kutu-dali-master-birlesimi.md)

## ✅ 2026-12-29 "Kutu" tasarımı: Takvim ekranı
Sekme "Sağlık ve tedavi karnesi" adıyla açılıyordu. Demodaki gibi üç görünümü var: Hafta, Ay, Rapor. Takvim yalnız okunur; doz Bugün'den işaretlenir.
- [x] Geçmiş gün plandan değil kayıtlardan okunur (`createDayReminderReader`): saati değişen, duraklatılan ilacın eski dozu kaybolmaz. Bugün'ün hafta şeridi de aynı yoldan okur.
- [x] Yeni durum "İşaretlenmedi": önceki günlerde kaydı olmayan doz "Kaçtı" sayılmaz. Uyum oranına da girmez, Rapor sayısını yazar.
- [x] Hafta: 7 gün × 4 göz. Bir gün tek dokunma hedefi; ekran okuyucu günü bir kez okur.
- [x] Ay: her gün 2 × 2 küçük kutu. Hafta ile Ay aynı seçili günü paylaşır.
- [x] Gün listesi: hap ya da fotoğraf, saat, durum, erteleme sayısı, atlama nedeni (ham anahtar değil, okunur metin).
- [x] Rapor: 7, 30, 90 gün; oran, önceki dönemle fark, vakte, haftaya ve ilaca göre dağılım, ölçümler, doktor raporu, özet paylaşma.
- [x] Tansiyon evreleri ve yönlendirme cümleleri değişmez; yalnız görünüm Kutu olur, ortalamalar seçilen dönemden hesaplanır. Doz kaydı yokken "uyumunuz %0" yazmaz.
- [x] Testler, inceleme, emülatör (açık, koyu, Kolay Mod, büyük yazı, TalkBack), kayıtlar.
- [ ] Gerçek telefon ve release derlemesinde deneme.

Demodan bilerek ayrılanlar: gün listesinde "Aldım" düğmesi yok, geçmiş kayıt yalnız okunur. Yedi sütun dar telefonda 48 dp'ye sığmıyor; günün tamamı (en az 35 dp × 230 dp) tek hedef yapıldı.

**Değerlendirme:** Beş uzman ve üç denetçi 28 bulgu yazdı; geçerli olanlar düzeltildi. En önemlisi: ilaca sonradan eklenen ya da uyku düzeni ayarıyla kayan saat, eski günlere "İşaretlenmedi" diye yazılıyordu. Kayıtsız dönemde doktor PDF'ine %100 gidiyordu, artık "—" yazıyor.

**Eczacı ya da hekim onayı bekleyen:** ortalama kan şekerinde 100 mg/dL sınırı ve "Takip Önerilir" (ölçümde açlık bilgisi yok), tansiyon evreleri ve yönlendirme cümleleri, "… alarmını gözden geçirin" satırı, rapordaki "En çok akşam dozları kaçıyor." türü cümleler.

**Sonraya kalan:** "Ölçüm ekle" penceresi 120/80/72 dolu açılıyor; ölçmeden "Kaydet"e basan bu değeri doktor raporuna yazar. `expo-linear-gradient` yalnız `HeroCard`da kaldı, K3 kararıyla birlikte ele alınacak.

## ✅ 2026-12-29 "Geri al" ve erteleme işleri "Kutu" dalında birleşti
Dal: `claude/android-design-list-6adda4`. `master` ve `claude/friendly-payne-08d129` alındı; 2026-12-30'da `master`a birleştirildi.
- [x] Bugün'ün ertelemesi ortak yoldan geçiyor (`snoozeDoses`): birlikte ertelenen dozların ya hepsi ertelenir ya hiçbiri.
- [x] Bugün'den ertelenince ana alarm sonraki güne geçiyor. Gece Modu'nda eski yinelemeler sürüyor, aynı doz iki koldan çalıyordu.
- [x] "Geri al" Gece Modu'nda kalan yinelemeyi de geri getiriyor. Alarm bir kez çaldıysa geri alınan doz o gece susuyordu.
- [x] 5.693 test geçti; iki düzeltme emülatörde 22:30 dozuyla denendi.
- [ ] Gerçek telefon ve release derlemesi denenmedi.

## ✅ 2026-12-29 "Kutu" tasarımı: İlaçlarım ekranı
Kapsam yalnız liste ekranı. Demodaki ilaç sayfası uygulamada hiç yok; ayrı iş, satıra dokununca şimdilik düzenleme açılır.
- [x] Ortak parçalar `HomeScreen` klasöründen çıkıyor: yazı ölçüsü ve bölüm başlığı.
- [x] Stok şeridi (`BlisterStrip`): son 10 hap tek tek görünür. Kutunun kaç adet olduğu kayıtta yok, oran çizilmez.
- [x] Satır: hap ya da fotoğraf, ad ve doz, saatler, her gün değilse takvimi, talimat, uyarı rozetleri, kalan stok.
- [x] Başlıkta "Seç"; seçim çubuğunda "Vazgeç" ve silme. Geri tuşu seçimden çıkar. Özet kartı kalkıyor.
- [x] Süzgeç: Devam eden, Duraklatılan, Stoku azalan. Seçiliye yeniden dokunmak kaldırır.
- [x] Silme sonucu pencereyle değil ekran okuyucuya duyurularak bildirilir (ders 29).
- [x] Bitiş tarihi geçen ilaç "Tedavi süresi biten" başlığında, bitiş tarihiyle. Önceden "aktif" görünüyordu, oysa alarmı çalmıyordu.
- [x] Testler, uzman incelemesi, emülatör, belge.
- [ ] Gerçek telefon ve release derlemesinde deneme.

Demodan bilerek ayrılanlar: "24 gün yeter" yazısı yok, çünkü "50 mg" gibi yazılan dozda kaç tablet alındığı kayıtta yok. Silmede "Geri al" yok, çünkü silme buluta da işleniyor.

**Değerlendirme:** Beş uzman 31 bulgu yazdı, denetçiler 16'sını doğruladı; 15'i düzeltildi. Kalan biri (ücretsiz ilaç sınırı uyarısı) geçersizdi: sınır iki planda da kapalı. Denetçilerin "kanıtsız" diye elediği iki bulgu TalkBack ile denenince gerçek çıktı ve düzeltildi: seçim modunun açılması ve arama sonucu okunmuyordu.

**Sonraya kalan:** Kolay Mod süzgeç çiplerini ve küçük düğmeleri büyütmüyor; ikisi ortak bileşen, bütün ekranları etkiler. Klinik cümleler için eczacı ya da hekim onayı hâlâ gerekiyor.

## ✅ 2026-12-29 Bugün ekranında "Geri al"
Yanlışlıkla "Aldım" ya da "Dozu atla" denen doz 10 saniye içinde geri alınır. Karar (2026-12-29): bakıcı bildirimi ve bulut kaydı bu süre dolunca gider; geri alınan doz telefondan hiç çıkmaz.
- [x] Temel: Kutu dalı bu dala yerelde birleştirildi (`734d1d15`).
- [x] Bekletme: süre içinde ne tekil kayıt ne tam eşitleme ne kuyruk kaydı gönderir. Uygulama kapanırsa kayıt sonraki açılışta gider.
- [x] Doz kaydı: geri alınan kayıt silinir, yerine geçtiği "kaçtı" ya da "atlandı" kaydı geri gelir, eşitleme dozu geri getirmez.
- [x] Stok: gerçekten düşen adet güncel stoğa eklenir, "stok azalıyor" bildirimi kaldırılır.
- [x] Alarm: bugünün alarmı ve erteleme geri kurulur, sonraki günün alarmı kaybolmaz. Süreye denk gelen alarm hemen çalar.
- [x] Ekran: şerit, Kolay Mod, büyük yazı, Türkçe ve İngilizce metin.
- [x] Testler, tip denetimi, lint; emülatörde gerçek alarmla deneme.
- [x] Kutu dalına birleştirildi; onunla birlikte 2026-12-30'da `master`a alındı.
- [ ] **Cihaz:** bakıcı hesabı bağlı telefonda "Aldım" → 10 saniye içinde geri al → bakıcıya bildirim gitmemeli. Geri almadan bekle → 10 saniye sonra bir bildirim gitmeli.
- [ ] **Cihaz:** TalkBack açıkken şerit duyuruluyor ve düğmeye süre dolmadan ulaşılıyor mu?
- Kapsam dışı: süre dolduktan sonra geri alma, alarm ekranı ve bildirimdeki "Aldım".
- Kayıt: [`docs/archive/v2.5.1_2026-12-29_16-48_bugun-geri-al.md`](../archive/v2.5.1_2026-12-29_16-48_bugun-geri-al.md)

## ✅ 2026-12-29 Stok, dozun adedi kadar düşüyor
- [x] "2 tablet" dozunda stok 2 düşüyor; adet bilinmiyorsa ("500 mg") eskisi gibi 1.
- [x] Yarım dozdan kalan ondalık stok dile göre yazılıyor ve formda düzenlenebiliyor.
- [ ] Yeni ilaçta stok birimi forma göre gelsin: "2 kapsül" dozunda birim "tablet" kalırsa stok 1 düşüyor.
- [x] Kutu ekranlarında stok sayıları `formatStockCount` ile yazılıyor, geri alma "2 tablet" dozuyla testli (2026-12-30).
- [ ] **Cihaz:** dozu "2 tablet", stoku 7, eşiği 5 olan ilaçta "Aldım" → stok 5, "Stok azalıyor" bildirimi geliyor.
- Kayıt: [`docs/archive/v2.5.1_2026-12-29_20-20_stok-doz-adedi-kadar-dusuyor.md`](../archive/v2.5.1_2026-12-29_20-20_stok-doz-adedi-kadar-dusuyor.md)

## ✅ 2026-12-29 Ertelenen doz: ayarlar ve kaçan doz süresi
- [x] Alarm ekranından ve bildirimden ertelenen doz kullanıcının ayarlarıyla kuruluyor (`snoozeDose`); gizlenen ad ve doz yazılmıyor.
- [x] "Kaçırıldı" süresi etkin ertelemenin çalma anından sayılıyor; erteleme kaydı bu süre dolmadan silinmiyor.
- [x] Gece Modu'na düşen erteleme tam ekran açmıyor, yanıtlanana kadar yineleniyor (kullanıcı kararı).
- [ ] Native "10 Dk Ertele" düğmesi erteleme kaydı yazmıyor; kaçan doz hesabı onu görmüyor.
- [ ] Dozu bakıcı başka telefondan işaretlerse bekleyen erteleme ve yinelemeleri iptal olmuyor.
- [x] Bugün ekranı da ortak yoldan erteliyor (`snoozeDoses`), `ScheduleSnoozeParams.settings` zorunlu.
- [x] **Emülatör (Android 15):** uygulama açıkken, kapalıyken, kilitli telefonda ve yeniden başlatmadan sonra erteleme; gece yinelemeleri, "Aldım" ve "kaçırıldı" süresi doğru. Ayrıntı arşiv kaydında.
- [ ] **Cihaz (gerçek telefon):** Gece Modu'nda ertele → melodi 5 dk arayla duyuluyor, "Aldım" deyince duruyor.
- [x] **Gece yarısını aşan doz:** "kaçırıldı" denetimi artık dünün dozlarına da bakıyor; 23:30 dozu ve geç ertelenen 22:30 dozu doğru güne yazılıyor. Emülatörde denendi.
- [ ] **Kaçırıldı denetiminin kalan boşlukları:** uygulama iki günden uzun açılmazsa aradaki günler kayıtsız kalıyor; stok takibi açık ilaçta sonraki doz uygulama açılmadan alınırsa dünkü kaçan doz yazılmıyor (stok düşümü de ilacın değişiklik damgasını yeniliyor). Bugün'de "Aldım" deyip geri almak da aynı damgayı yeniliyor: doz sonra yanıtsız kalırsa "kaçtı" yazılmıyor.
- Kayıt: [`docs/archive/v2.5.1_2026-12-29_16-06_ertelenen-doz-ayar-ve-kacan-doz.md`](../archive/v2.5.1_2026-12-29_16-06_ertelenen-doz-ayar-ve-kacan-doz.md)

## 🟡 2026-12-29 "Kutu" tasarımı uygulamaya geçiyor: Bugün ekranı
Karar (2026-12-29): bütün ekranlar Kutu olacak, Material 3 dalı (`claude/flow-mcp-app-redesign-11141b`) rafta kaldı, birleştirilmeyecek. Şartname: [`docs/design/yeniden-tasarim/`](../design/yeniden-tasarim/README.md).
- [x] Günün hatırlatmaları tek yerden okunuyor (`stores/helpers/dayReminders.ts`); şerit ile kartın sayısı artık aynı.
- [x] Kutu renkleri (`theme/pillbox.ts`), hap çizimi (`PillGlyph`), dakikalık saat (`useNow`).
- [x] Yeni ekran: dört gözlü kutu, sıradaki doz, günün listesi, doz pencereleri. Kolay Mod aynı ekranın büyük hâli.
- [x] Atlama nedeni baştan seçili gelmiyor (alarm ekranında da).
- [x] Nötr renkler ve alt menü Kutu'ya geçti; ortak bileşenlerdeki sabit griler temaya bağlandı. Yenilenmemiş ekranlardaki griler kendi sıralarında değişecek.
- [x] Testler: erken alım onayı, erteleme hakkı, seçilen güne yazma, geç doz, çift dokunuş, ayarların bildirime geçmesi.
- [x] Beş denetim (kod, erişilebilirlik, klinik metin, görsel, QA): 46 bulgu; doğrulananlar düzeltildi.
- [x] Emülatör: açık, koyu, Kolay Mod, 1,25 ve 2,0 yazı ölçeği, 360 dp ekran, gerçek erteleme alarmı.
- [ ] Gerçek telefonda ve TalkBack ile deneme (yalnız emülatörde, debug kabukta denendi).
- [ ] Sıradaki ekranlar: İlaçlarım, Takvim, Ayarlar, İlaç ekle, Alarm.
- [ ] **Var olan alarm hataları (denetimde bulundu, bu işte dokunulmadı):** alarm ekranındaki "Ertele" kullanıcının ayarını geçirmiyor (`useAlarmController.ts:845`), gizlenen ilaç adı bildirimde görünebilir. `markMissedReminders` bekleyen ertelemeyi bilmiyor, bakıcıya erken "kaçtı" bildirimi gidebilir.
- [ ] **Karar gerekiyor:** dün gece kaçan doz sabah Bugün'de görünmüyor. Hafta şeridinden dünü açınca görülür, Kolay Mod'da şerit olmadığı için görülmez.
- [x] İşaretlenen dozu geri alma: ayrı iş olarak yapıldı (yukarıdaki bölüm).
- [ ] **Eczacı ya da hekim onayı:** gecikme süreleri, etkileşim, unutulan doz ve yan etki cümleleri (liste README'de).
- Demo kaydı: [`docs/archive/v2.5.1_2026-12-29_05-10_yeniden-tasarim-demosu.md`](../archive/v2.5.1_2026-12-29_05-10_yeniden-tasarim-demosu.md)
- Uygulama kaydı: [`docs/archive/v2.5.1_2026-12-29_14-52_kutu-bugun-ekrani.md`](../archive/v2.5.1_2026-12-29_14-52_kutu-bugun-ekrani.md)

## ✅ 2026-12-29 Alarm kartındaki rozetler de gizleniyor
- [x] Ayar açık ve telefon kilitliyken "Hayati İlaç" ve kullanım talimatı rozetleri yok, kilit açılınca geri geliyor (testle doğrulandı).
- [ ] **Cihaz:** ayar açıkken hayati bir ilacın alarmını kilitli telefonda çaldır → rozet yok → kilidi aç → ad ve rozetler görünür.
- Kayıt: [`docs/archive/v2.5.1_2026-12-29_02-00_alarm-karti-rozet-gizliligi.md`](../archive/v2.5.1_2026-12-29_02-00_alarm-karti-rozet-gizliligi.md)

## ✅ 2026-12-28 PR 8 master'a alındı
- [x] İlaçlarım'da toplu silme, arama ve boş sonuç düzeltmeleri; CI'a Kotlin testi ve Android Lint.
- [ ] **Hata (telefonda görüldü, incelenmedi):** Bugün ekranında hafta şeridi "1/2 alındı" derken kart "0/2" gösterdi; hiç doz alınmamıştı.
- [ ] **Hata (telefonda görüldü, incelenmedi):** "İlaç başarıyla eklendi" penceresi kapandıktan sonra alt menüye ilk dokunuş iki kez yutuldu.
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_23-24_pr8-birlestirme.md`](../archive/v2.5.1_2026-12-28_23-24_pr8-birlestirme.md)

## ✅ 2026-12-28 "Geç mi Kaldım?" penceresi: ad gizliliği ve süre
- [x] Ayar açık ve telefon kilitliyken pencerede ad yok, kilit açılınca geri geliyor (emülatörde denendi).
- [x] Süre dozun tam tarihinden; bilinmiyorsa ya da doz gecikmediyse yazılmıyor.
- [ ] **Karar bekliyor:** "çift doz almayın" cümlesi eczacı ya da hekim onayında; metnine dokunulmadı.
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_23-02_gec-kaldim-penceresi-ad-ve-sure.md`](../archive/v2.5.1_2026-12-28_23-02_gec-kaldim-penceresi-ad-ve-sure.md)

## ✅ 2026-12-28 Tasarım ekibi ajanları
- [x] On rol `.claude/agents/` altında ajan oldu; ortak kurallar ve akış [`docs/agents/TASARIM_EKIBI.md`](../agents/TASARIM_EKIBI.md) içinde.
- [ ] Akışı gerçek bir ekran işinde baştan sona dene (şimdiye dek yalnız klinik denetçi denendi).
- [x] **Denemede bulunan hata düzeltildi:** "Geç mi Kaldım?" penceresinde ad gizliliği ve süre ([kayıt](../archive/v2.5.1_2026-12-28_23-02_gec-kaldim-penceresi-ad-ve-sure.md)).
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_22-41_tasarim-ekibi-ajanlari.md`](../archive/v2.5.1_2026-12-28_22-41_tasarim-ekibi-ajanlari.md)

## ✅ 2026-12-28 Bakıcıya gelen SOS PIN beklemiyor
- [x] SOS kilitliyken PIN'siz görünüyor; "ilaç alındı / atlandı" bildirimleri PIN bekliyor. Parmak izi penceresi SOS'u örtmüyor (emülatörde denendi).
- [x] SOS ekrandayken gelen doz bildirimi onun yerine geçmiyor.
- [ ] **Cihaz (iki telefon):** bakıcının telefonu ve uygulaması kilitliyken hasta SOS'a basar → çağrı PIN'siz görünür → ara / kapat → uygulama PIN ister.
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_21-16_sos-cagrisi-pin-beklemiyor.md`](../archive/v2.5.1_2026-12-28_21-16_sos-cagrisi-pin-beklemiyor.md)

## ✅ 2026-12-28 Uyarı kutuları da uygulama kilidine uyuyor
- [x] 36 `Alert.alert` çağrısı `useAlert`'e taşındı; kutular kilitliyken görünmüyor, kilit açılınca geri geliyor (emülatörde siren ve e-Reçete onayıyla denendi). Yerel `Alert` artık lint hatası.
- [x] Son kullanma tarihi takvimi kilitlenince kapanıyor.
- [x] PIN'den sonra uyarı, açıldığı pencerenin üstünde geri geliyor ([kayıt](../archive/v2.5.1_2026-12-28_21-51_sos-ve-uyari-kutulari-birlestirme.md)).
- [x] **Karar:** siren çalarken uygulama kilitlenirse kilit ekranından PIN'siz susturulur ([kayıt](../archive/v2.5.1_2026-12-28_23-17_siren-kilit-ekranindan-susturuluyor.md)).
- [ ] **Cihaz:** acil durum ekranından siren çal → uygulamadan çık, dön → "Sireni sustur" → ses kesiliyor, uygulama PIN istiyor.
- [ ] **Cihaz:** e-Reçete onayı açıkken uygulamadan çık, dön → yalnız PIN görünüyor → PIN'den sonra onay geri geliyor.
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_21-08_kilitliyken-uyari-kutulari.md`](../archive/v2.5.1_2026-12-28_21-08_kilitliyken-uyari-kutulari.md)

## ✅ 2026-12-28 Kilitliyken açık pencereler ve PIN'i olmayan kişi
- [x] Açık pencereler kilitliyken görünmüyor, kilit açılınca yazılanlarla geri geliyor; alarm PIN'siz yanıtlanıyor (emülatörde önce/sonra denendi).
- [x] PIN'i olmayan kişi parmak izi penceresini yeniden açabiliyor (emülatörde önce/sonra denendi).
- [x] **Yerel uyarı kutuları** ve son kullanma tarihi takvimi de kilide uyuyor ([kayıt](../archive/v2.5.1_2026-12-28_21-08_kilitliyken-uyari-kutulari.md)).
- [x] **Karar:** bakıcının SOS penceresi alarm gibi PIN'siz görünür ([kayıt](../archive/v2.5.1_2026-12-28_21-16_sos-cagrisi-pin-beklemiyor.md)).
- [ ] **Cihaz:** rıza ya da melodi penceresi açıkken uygulamadan çık, dön → yalnız PIN görünüyor → PIN'den sonra pencere geri geliyor.
- [ ] **Cihaz (yalnız parmak izi, PIN yok):** pencereyi kapat → "Parmak iziyle aç" ile gir.
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_19-02_kilitliyken-acik-pencereler-ve-pinsiz-kullanici.md`](../archive/v2.5.1_2026-12-28_19-02_kilitliyken-acik-pencereler-ve-pinsiz-kullanici.md)

## ✅ 2026-12-28 Parmak izi penceresi çalan alarmı örtmüyor
- ✅ Alarm gelince açık doğrulama penceresi kapanıyor, alarm kapanınca yeniden soruluyor. Telefon kilitliyken ya da uygulama arka plandayken pencere açılmıyor (dört senaryo emülatörde denendi).
- [x] **Yalnız parmak izi, PIN yok:** pencereyi kapatan kişiye "yeniden dene" yolu eklendi ([kayıt](../archive/v2.5.1_2026-12-28_19-02_kilitliyken-acik-pencereler-ve-pinsiz-kullanici.md)).
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_17-37_parmak-izi-penceresi-calan-alarmi-ortmuyor.md`](../archive/v2.5.1_2026-12-28_17-37_parmak-izi-penceresi-calan-alarmi-ortmuyor.md)

## ✅ 2026-12-28 Kilit altındaki ekran ekran okuyucuya kapalı
- ✅ PIN ekranı açıkken alttaki ekran okunmuyor ve TalkBack ile çalıştırılamıyor; çalan alarm okunuyor (emülatörde TalkBack ile denendi).
- ✅ PIN belirleme alanı rakamları ekran okuyucuya ve klavyeye açık vermiyor ([kayıt](../archive/v2.5.1_2026-12-28_18-26_pin-alani-rakamlari-sizdirmiyor.md))
- [ ] **PIN kuralı metni:** `25` ya da `26` ile biten veya ardışık rakamlı PIN "4-6 haneli olmalı" hatasıyla reddediliyor; gerçek neden yazmıyor.
- [ ] **Cihaz:** TalkBack açıkken kilitli ekranda yalnız PIN okunuyor.
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_12-49_kilit-altindaki-ekran-okuyucuya-kapali.md`](../archive/v2.5.1_2026-12-28_12-49_kilit-altindaki-ekran-okuyucuya-kapali.md)

## ✅ 2026-12-28 Uygulama kilidi çalan alarmı örtmüyor
- ✅ PIN katmanı açık ekrana göre çiziliyor; tek istisna alarm ekranı (`AppLockLayer`). Biyometrik istem alarm kapanınca açılıyor.
- [ ] **Cihaz:** PIN kur → uygulamayı kapat → doz alarmı çalınca PIN'siz "Aldım" de → uygulama PIN istiyor.
- [ ] **Cihaz (biyometrik):** aynı deneme parmak izi açıkken; pencere alarm kapandıktan sonra açılmalı.
- [x] Rıza ekranlarını içeren `master` ile birleştirildi ([kayıt](../archive/v2.5.1_2026-12-28_12-06_pin-duzeltmesi-master-birlesimi.md))
- [x] **Biyometrik yarış:** emülatörde kanıtlandı ve düzeltildi ([kayıt](../archive/v2.5.1_2026-12-28_17-37_parmak-izi-penceresi-calan-alarmi-ortmuyor.md))
- [x] **Kilit ve pencereler:** RN `Modal` pencereleri kilitlenince PIN'in üstünde kalıyordu; düzeltildi ([kayıt](../archive/v2.5.1_2026-12-28_19-02_kilitliyken-acik-pencereler-ve-pinsiz-kullanici.md))
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_10-42_pin-calan-alarmi-ortmuyor.md`](../archive/v2.5.1_2026-12-28_10-42_pin-calan-alarmi-ortmuyor.md)

## ✅ 2026-12-28 Alarm dalı master'a alındı
- [x] Alarm, erteleme, SOS, bakıcı düzeltmeleri ve ölü kod temizliği açık rıza akışıyla birleştirildi
- [x] Bağımsız inceleme (birleşme kusuru yok), tam test
- [ ] **Rıza geri alınınca bakıcı:** hasta eşitlemeyi kapatıp buluttaki kopyayı silmezse bakıcının telefonu eski programla çalmayı sürdürür; rıza metni "bakıcınız bildirim almaz" diyor
- [x] **Rıza penceresi ve alarm:** alarm ekranı bağlantıyla açılsa da açık rıza penceresi üstünde kalmıyor ([kayıt](../archive/v2.5.1_2026-12-28_11-05_riza-penceresi-alarmin-ustunde-kalmiyor.md))
- [ ] **Cihaz:** birleşik koddan yeni APK derle; kilitli ekranda doz alarmı ve rıza ekranlarını birlikte dene
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_10-27_alarm-dali-master-birlesimi.md`](../archive/v2.5.1_2026-12-28_10-27_alarm-dali-master-birlesimi.md)

## ✅ 2026-12-28 Açık rıza akışı ve gizlilik politikası bağlantısı
**Karar (kullanıcı, 2026-12-27):** bulut eşitlemesi de açık rızaya bağlanacak.

**Doğrulandı (`8f884be`):** kodda rıza kaydı, rıza ekranı, "Ayarlar → Gizlilik" bölümü ve politika bağlantısı yok. Gemini'ye giden her istek `aiMedicineService.ts` içindeki `callGeminiGenerate`'ten geçiyor. Ekranlardan dört yol var: kutu fotoğrafı, toplu fotoğraf, etkileşim ekranındaki yapay zekâ sekmesi ve prospektüs ekranı (`useMedicineProspectusController.ts:44`; ekran kayıtlı, ona giden düğme yok).

- [x] Rıza kaydı: verildi/geri alındı, tarih ve metin sürümü. Kayıt okunamazsa rıza yok sayılır; metin sürümü veya hesap değişince yeniden sorulur.
- [x] `callGeminiGenerate` rıza yokken istek atmaz (tek kapı); ekranlar bunu "sonuç yok" hatasından ayırır.
- [x] Rıza penceresi: kamera açılmadan ve yapay zekâ sekmesi analize başlamadan önce sorulur. Reddeden kişi elle giriş, barkod ve ilaç–ilaç/gıda denetimini kullanmaya devam eder.
- [x] Ayarlar → Gizlilik: yapay zekâ rızasını verme/geri alma ve politika bağlantısı. Adres tek sabitte; boşken bağlantı görünmez.
- [x] Bulut eşitlemesi rızası: hesapla girişte sorulur; yanıt yokken veya reddedilince ilaç, saat, doz kaydı ve ayar buluta gitmez. Çıkışta telefondaki tek kopyanın silineceği söylenir.
- [x] Türkçe ve İngilizce metin (hukukçu onayına kadar yer tutucu), testler, KVKK taslağı 8. bölüm, politika 9. bölüm ve arşiv kaydı.
- [x] Bağımsız inceleme, dar ekran görünümü, tam test

**İnceleme:** bağımsız inceleme rızasız kaçak yol bulmadı. Bulduğu iki kusur düzeltildi: sonradan verilen rızada telefondaki yeni ilaçların yüklenmemesi ve diske yazılamayan geri almanın yeniden açılışta geri gelmesi.

**Ek kararlar (kullanıcı, 2026-12-28):** SOS izinden bağımsız gider ve izin ekranında yazar; buluttaki eski kopya kendiliğinden silinmez, kişiye sorulur.

- [x] İzin ekranına SOS cümlesi
- [x] Eşitleme reddedilince ya da kapatılınca "buluttaki kopya da silinsin mi?" sorusu; Ayarlar → Gizlilik'te silme satırı
- [x] 24 saatten eski doz kaydı bakıcıya bildirilmez (sunucu ve bakıcı uygulaması)
- [x] **Yayın:** kural canlıda, yalnız `onMedicineLogCreated` ([kayıt](../archive/v2.5.1_2026-12-28_09-48_eski-doz-bildirimi-yayini.md))
- [x] `master`'daki sunucu kodu canlıdan eskiydi; alarm dalı 2026-12-28'de alındı

- ⏳ **Açık (hukuk):** rıza metinlerinin onayı; buluttaki kopyayı sormanın yeterli olup olmadığı; SOS'un dayanağı; rıza kaydının sunucuda da tutulup tutulmayacağı.
- ⏳ **Açık:** politika adresi (`PRIVACY_POLICY_URL` boş, bağlantı görünmüyor).
- [ ] **Cihaz:** hesapla gir → izin verme → ilaç ekle, alarm çalıyor ve doz kaydediliyor → Ayarlar → Gizlilik'ten aç → ilaç bakıcıda görünüyor.
- Kayıt: [`docs/archive/v2.5.1_2026-12-28_00-26_acik-riza-akisi.md`](../archive/v2.5.1_2026-12-28_00-26_acik-riza-akisi.md), [`docs/archive/v2.5.1_2026-12-28_02-08_bulut-kopyasi-silme.md`](../archive/v2.5.1_2026-12-28_02-08_bulut-kopyasi-silme.md)

## ✅ 2026-12-27 Uygulama kilidinin durumu tek kaynaktan
- ✅ `securityEnabled` cihaza özel; bulut ve yedekteki değer yok sayılıyor. Güvenlik ekranı durumu kapının okuduğu kayıttan alıyor.
- ✅ Kilit süresini ya da biyometriyi değiştirmek açık kilidi artık kapatmıyor; "açık" görünüp PIN sormayan kayıt düzeltildi.
- [ ] **Cihaz:** PIN kur → çıkış yap, yeniden gir → Güvenlik ekranı "açık" yazıyor ve uygulama kapat/aç sonrası PIN soruyor.
- [ ] **İki cihaz:** birinde kilidi aç → diğerinde ekran "kapalı" kalıyor ve PIN sorulmuyor.
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_12-18_uygulama-kilidi-tek-kaynak.md`](../archive/v2.5.1_2026-12-27_12-18_uygulama-kilidi-tek-kaynak.md)

## ✅ 2026-12-27 Fotoğraftan okunamayan günlük doz sayısını sorma

- [x] Doz sayısının kayda gidişini ve e-reçete örneğini incele, testleri yaz
- [x] Geçersiz ya da yazmayan doz sayısını kullanıcıya sordur
- [x] Ad ve doz metnini doğrula, eski kayıtların yedeği reddettirmesini önle
- [x] Bağımsız inceleme, dar ekran görünümü, tam test
- [x] CHANGELOG ve arşiv kaydı

**İnceleme:** üç açıdan bağımsız inceleme ciddi kusur bulmadı; küçük bulgular düzeltildi (okunan 8x düğmesinin kaybolması, "false" metninin ilacı hayati işaretlemesi). Tam test, yedekte eksi doz sayısının da kabul edildiğini yakaladı; eski sözleşme korundu.

- ⏳ **Açık:** gerçek fotoğrafla ve telefonda deneme yapılmadı.
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_23-32_fotograf-doz-sayisi-sorulur.md`](../archive/v2.5.1_2026-12-27_23-32_fotograf-doz-sayisi-sorulur.md)

## ✅ 2026-12-27 Tıbbi kimlikte tutulmayan kilit ekranı sözü
- ✅ Hiçbir şey yapmayan "Kilit ekranında göster" anahtarı kaldırıldı; form kartın telefon kilitliyken görünmediğini yazıyor (TR/EN, testli).
- **Doğrulanmadı:** formun telefonda görünümü.
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_23-21_tibbi-kimlik-kilit-ekrani-vaadi.md`](../archive/v2.5.1_2026-12-27_23-21_tibbi-kimlik-kilit-ekrani-vaadi.md)

## ✅ 2026-12-27 Fotoğraftan okunan ilaç formunu doğrulama

- [x] Formun kayda ulaştığı yolları çıkar, hatayı gösteren testleri yaz
- [x] Formu listedeki koda çevir (`normalizeMedicineForm`), istemlere kod listesini ekle
- [x] Eski fotoğraf kayıtlarının yedeği reddettirmesini önle (form ve talimat)
- [x] Bağımsız inceleme, bulguların düzeltilmesi, tam test
- [x] CHANGELOG ve arşiv kaydı

**İnceleme:** üç açıdan bağımsız inceleme altı eşleştirme kusuru buldu ("topikal çözelti" şurup, "içilebilir ampul" iğne sayılıyordu), düzeltildi. Aynı yanıtın başka alanlarında üç eski kusur çıktı, açık bırakıldı.

- ⏳ **Açık:** gerçek fotoğrafla deneme yapılmadı.
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_12-25_fotograf-form-dogrulama.md`](../archive/v2.5.1_2026-12-27_12-25_fotograf-form-dogrulama.md)

## ✅ 2026-12-27 Form seçiciye saşe, fitil ve flaster

- [x] Formu kullanan yerleri tara, eksikleri gösteren testleri yaz
- [x] Form listesini tek kaynağa indir (`mobile/src/utils/medicineForms.ts`), eksik formları ekle
- [x] İnhalerli yedeğin geri yüklenmesini düzelt
- [x] Bağımsız inceleme, dar ekran görünümü, tam test
- [x] CHANGELOG ve arşiv kaydı

**İnceleme:** iki açıdan bağımsız inceleme (arayüz, veri akışı) kod düzeltmesi gerektiren kusur bulmadı. İnhalerli yedeğin reddedildiği, form listesinin kopyaları taranırken ortaya çıktı.

- ⏳ **Açık:** telefonda görülmedi.
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_11-35_form-secici-sase-fitil-flaster.md`](../archive/v2.5.1_2026-12-27_11-35_form-secici-sase-fitil-flaster.md)


## ✅ 2026-12-27 Güvenlik ekranındaki yanlış şifreleme vaadi
- ✅ "256-bit", "AES" ve "Uçtan uca şifreli" kaldırıldı; yerine kilidin gerçek davranışı yazıldı. Geri gelmesini `encryptionClaims.test.ts` engelliyor.
- ⏳ **Açık (hukuk kararı):** gizlilik politikası ve mağaza metni koda göre yeniden yazıldı (taslak). Hukukçu onayı ve politika adresi bekliyor (rıza ekranı 2026-12-28'de eklendi): [`GIZLILIK_METNI_KOD_KANITI.md`](../legal/GIZLILIK_METNI_KOD_KANITI.md)
- ✅ `securityEnabled` buluttan geldiği için ikinci cihazda ekrandaki kilit durumu yanlış olabiliyordu; düzeltildi (yukarıdaki bölüm).
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_11-34_guvenlik-ekrani-sifreleme-vaadi.md`](../archive/v2.5.1_2026-12-27_11-34_guvenlik-ekrani-sifreleme-vaadi.md)

## ✅ 2026-12-27 İlaç tanıma veri tabanı güncellemesi

- [x] 22.12.2026 TİTCK listesini indir, denetle
- [x] İki betiği tek dönüştürücüde birleştir, eksik listeye karşı koru
- [x] Doz ve form okumasını düzelt (önce test)
- [x] Eski/yeni liste ve ekran sonucu karşılaştırması
- [x] Bağımsız inceleme, bulguların düzeltilmesi, tam test
- [x] CHANGELOG ve arşiv kaydı

**İnceleme:** 203 yeni ilaç tanınıyor; 7.804 ortak aktif ilacın 3.129'unda doz, 1.530'unda form değişti. İnceleme, ilk düzeltmenin Firebase'den gelen tahmini formu da kesin saydığını yakaladı; kayıt artık kaynağını taşıyor.

- ⏳ **Açık:** cihazda gerçek kutuyla deneme.
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_10-39_titck-ilac-veritabani-guncellemesi.md`](../archive/v2.5.1_2026-12-27_10-39_titck-ilac-veritabani-guncellemesi.md)

## ✅ 2026-12-27 E-reçetede uyarısız kalan ad hataları
- ✅ Dozu yazmayan ilaç yanındakiyle sessizce birleşmiyor; "DE-NOL" kesilmiyor; "ilaçlarınızı" cümlesi ve kısa notlar ilaç sanılmıyor.
- ✅ 16.657 gerçek ilaç adıyla eski/yeni karşılaştırma yapıldı; küçük sürümü kalıcı test (`ereceteParser.gercekAdlar.test.ts`).
- ✅ Bağımsız inceleme bir yeni kayıp buldu (`ALDACTONE` fiil sanılıyordu), giderildi.
- ✅ Dozu ve gücü yazmayan liste "geçmiş olsun" ile aynı satırdaysa kaybolmuyor: [arşiv kaydı](../archive/v2.5.1_2026-12-27_10-57_erecete-dozsuz-liste.md).
- ⏳ **Açık:** noktalama olmadan kişi adına yapışan tek dozsuz ilaç (`Dr. ALI VELI PAROL. Gecmis olsun`) hâlâ boş dönüyor.
- Kayıt: [`docs/archive/v2.5.1_2026-12-27_10-12_erecete-sessiz-hatalar.md`](../archive/v2.5.1_2026-12-27_10-12_erecete-sessiz-hatalar.md)

## ✅ 2026-12-26 E-reçetede günlük doz sayısı sessizce 1'e düşmüyor

Ayrıntı: [docs/archive/v2.5.1_2026-12-26_14-45_erecete-gunluk-doz-sayisi.md](../archive/v2.5.1_2026-12-26_14-45_erecete-gunluk-doz-sayisi.md)

- ✅ `(3x1) (Tok)`, parantezsiz `günde 3 kez`, alt satırdaki doz ve benzer yazımlar okunur; okunamayan ya da her gün alınmayan ilaç kullanıcıya sorulur.
- ✅ Aynı satırdaki ikinci ilaç kaybolmuyor (`PAROL 3x1, MAJEZIK 3x1`; `1. PAROL (3x1) 2. İBURAMIN (3x1)`): [arşiv kaydı](../archive/v2.5.1_2026-12-26_15-23_erecete-ayni-satirda-ikinci-ilac.md).
- ✅ İlaçla aynı satırdaki `RECETE TURU:`, `GECMIS OLSUN`, `KIRMIZI RECETE` gibi metin ilacı düşürmüyor: [arşiv kaydı](../archive/v2.5.1_2026-12-26_16-48_erecete-baslik-metni-ilaci-dusurmesin.md).
- ⏳ **Açık:** cihazda gerçek e-reçete SMS'iyle deneme.

## ✅ 2026-12-26 İlaçlarım iyileştirmelerini (PR 7) yeni tasarıma uyarlama

- [x] PR 7 dalını birleştir, üç dosyadaki çakışmayı yeni tasarıma göre çöz
- [x] "Stok az" filtresini ve sayacını tek kurala bağla
- [x] Testler (3 yeni konu), tam test, tip, lint, iki bağımsız inceleme

**İnceleme:** etiketler, okunur duraklatılmış kart ve filtre düzeltmesi alındı; görünüm yeni tasarımdan. Emülatörde/telefonda görülmedi. Kayıt: [v2.5.1_2026-12-26_14-45_ilaclarim-pr7-uyarlamasi.md](../archive/v2.5.1_2026-12-26_14-45_ilaclarim-pr7-uyarlamasi.md)

## ✅ 2026-12-26 Menülerin ortak dille yeniden tasarımı ("Dolu Göz")

Dil şartnamesi: [docs/design/DOLU_GOZ_MENU_DILI.md](../design/DOLU_GOZ_MENU_DILI.md)

- [x] Menü envanteri (135 yüzey) ve emülatörde "önce" görüntüleri
- [x] Üç öneri: Fable "Blister", Astra "Doz Pusulası", Opus "Haftalık Kutu"; çapraz değerlendirme
- [x] Ortak dil kararı: Blister temeli + Pusula'nın görev adlı grupları + Kutu'nun alarm durum kartı
- [x] Ortak katman: `theme/menu.ts`, `SelectionEye`, `OptionRow`, `OptionSheet`, `HeaderIconButton`, `MenuSwitch`, `BottomTabBar`; `SegmentTabs`/`Chip`/`ActionSheetMenu`/`ConfirmDialog`/`ModalSheet`/`CustomAlert`/`SettingRow` uyarlandı
- [x] Ekranların taşınması (7 paket)
- [x] Tam test, tip, lint; çapraz kod incelemesi
- [x] Emülatörde "sonra" görüntüleri (açık/koyu, 1.3/2.0 yazı, Kolay Mod, farklı vurgu)
- [x] Görselli rapor, CHANGELOG, arşiv kaydı

### İnceleme (2026-12-26)

- **Sonuç:** "seçili" sekiz ayrı çizimden tek çizime indi; bütün menüler ortak katmanı kullanıyor. Hiçbir ayar kaldırılmadı.
- **Eskiden kalma hatalar düzeltildi:** uydurma "Yemekten Sonra" etiketi, listede olmayan geçerli ses düzeyi, misafire "eşitleme açık", sabit güne göre yaş, büyük yazıda bölünen "Ertele".
- **Yeni tasarımda çıkıp incelemede yakalananlar düzeltildi:** bildirim izni kapalıyken olumlu yazan alarm kartı, bazı formlarda çift klavye payı.
- **Doğrulandı:** 337 test paketi / 4627 test geçti (69 atlandı, 0 başarısız); `tsc` temiz; lint 0 hata. Emülatörde açık/koyu tema, %130/%200 yazı, Kolay Mod ve iki farklı vurgu rengi gözle incelendi.
- **Doğrulanmadı:** fiziksel cihaz, TalkBack, girişli bakıcı/hasta ayrıntısı, İngilizce görünüm.
- ✅ Güvenlik ekranındaki şifreleme ifadeleri düzeltildi (2026-12-27, en üstteki bölüm).
- **Açık:** `CaregiverScreen.test.tsx` tek işçide bitince Jest süreci kapanmıyor (bu değişiklikten önce de öyleydi, `npm run test:caregiver` bekler).
- Kayıt: [v2.5.1_2026-12-26_06-20_menu-dili-dolu-goz.md](../archive/v2.5.1_2026-12-26_06-20_menu-dili-dolu-goz.md), rapor: [rapor.html](../design/menu-yeniden-tasarim/rapor.html)

## ✅ 2026-12-26 İçe aktarmada kullanım talimatı tahmini kaldırıldı

Ayrıntı: [docs/archive/v2.5.1_2026-12-26_10-45_ice-aktarma-talimat-tahmini.md](../archive/v2.5.1_2026-12-26_10-45_ice-aktarma-talimat-tahmini.md)

- ✅ Ayrıştırıcı, e-reçete/toplu ekleme modalları, AI fotoğraf, reçete tarayıcı, barkod ve store: talimat yazmıyorsa boş kalır.
- ✅ PDF raporunda `any_time` Türkçe/İngilizce okunur; yatış gece yarısını geçince tek doz saati düzeltildi.
- ✅ E-reçete ayrıştırıcısının günlük doz sayısını 1'e düşürmesi ayrı işte düzeltildi (üstteki bölüm).
- ✅ Barkod çıkarımında BID/TID/QID yalnız sıklığı belirler; aç/tok ilacın kendi kuralından gelir.
- ⏳ **Açık (ürün kararı):** barkod çıkarımındaki ilaç sınıfı kuralları (ör. ağrı kesici → tok) formda öneri olarak duruyor.
- ⏳ **Açık:** inceleme ekranlarının emülatör kontrolü ve gerçek Gemini yanıtı.


## 🧭 2026-12-25 Süper admin paneli ve yapay zekâ sağlayıcıları (1. aşama yazıldı, yayın bekliyor)

Plan: [2026-12-25-super-admin-paneli-ve-ai-saglayicilari.md](../plans/2026-12-25-super-admin-paneli-ve-ai-saglayicilari.md)

- [ ] 0. Hazır Gemini düzeltmesini yayınla
- [x] 1. İstatistik paneli: kod ve testler tamam ([kayıt](../archive/v2.5.1_2026-12-25_12-10_istatistik-paneli.md))
- [x] 1a. Panel tasarımı: "Kontrol masası" ([kayıt](../archive/v2.5.1_2026-12-25_13-20_panel-tasarimi.md))
- [x] 1b. Paneli yayınla: site ve üç işlev canlıda (2026-12-25); panel, reCAPTCHA ve App Check canlıda; yönetici yetkisi verildi (2026-12-26); panele girildi, sayılar canlı kaynakla karşılaştırıldı; gece kaydının ilk çalışması (02:50) izlenecek
- [ ] 2. Sağlayıcı katmanı
- [ ] 3. Panelde yapay zekâ ayarları
- [ ] 4. Gemini ile yeni modeli karşılaştır
- [ ] 5. Uygulamada rıza ekranı ve metinler
- [ ] 6. Hukuki kontrolden sonra geçiş

## 🩹 2026-12-23 Temizlikte bulunan dört hata

Kök nedenler: [raporun 4. bölümü](olu-kod-raporu-2026-12-22.md) · Sonuç: [arşiv kaydı](../archive/v2.5.1_2026-12-23_00-15_sos-bakici-skt-katalog-duzeltmeleri.md)

- [x] SOS yalnız sunucuda onaylanan bakıcıyı sayar; doğrulanamazsa 112'yi önerir; her ağ adımı 10 sn ile sınırlı
- [x] Bakıcı, okunamayan programda yüzde yerine nedenini görür; okunamayan doz "Bilinmiyor"
- [x] Son kullanma etiketi ile rengi aynı takvim gününü sayar; bozuk tarihte rozet çizilmez
- [x] Hiç çalışmayan istemci katalog yazması silindi, kural kapalı kaldı
- [ ] Gerçek cihazda dene: SOS (internet açık, kapalı, gönderirken kesilen) ve bakıcı ekranı (izin kapalı, çevrimdışı)
- [x] Bakıcının sayımı, doz listesi ve "İlaç saati geldi" bildirimi yalnız hastanın bugün alacağı dozları kapsar ([arşiv kaydı](../archive/v2.5.1_2026-12-23_00-45_bakici-bugunun-dozlari.md))
- [x] Bakıcının telefonuna kurulmuş "İlaç saati geldi" bildirimi, doz alınınca ya da kapatılınca iptal edilir ([arşiv kaydı](../archive/v2.5.1_2026-12-23_02-00_bakici-bildirim-iptali.md))
- [x] Bakıcının uygulaması kapalıyken kapatılan hatırlatma/ilaç: sunucu sessiz mesaj gönderir, telefon bildirimleri eşitler ([arşiv kaydı](../archive/v2.5.1_2026-12-23_01-45_bakici-sessiz-program-mesaji.md))
- [x] Canlı sunucu işlevleri çalışmıyordu: kart reddedildiği için fatura hesabı kapanmıştı (günlükte ilk görülen 2026-12-21 21:49). 2026-12-23 15:07'de yeniden açıldı; 12 işlevin hepsi `ACTIVE`. Kesinti sırasındaki SOS ve doz push'ları gitmedi
- [x] `onMedicineWritten`, `onReminderTimeWritten`, `onCaregiverRelationshipWritten` 2026-12-23 15:09'da yayınlandı; etkisi yeni uygulama sürümüyle başlar
- [ ] Fatura hesabı kapanırsa haber verecek bir uyarı kur: kesinti iki gün fark edilmedi, SOS push'u da durdu
- [x] Gerçek cihaz denemesi için imzalı APK derlendi, emülatörde açılışı görüldü ([arşiv kaydı](../archive/v2.5.1_2026-12-23_15-45_imzali-deneme-apk.md))
- [x] `migrateCaregiverRelationshipIds` canlıda yoktu, 2026-12-23 22:34'te yayınlandı ([arşiv kaydı](../archive/v2.5.1_2026-12-23_22-34_iliski-tasima-islevi-yayini.md))
- [x] Okunamayan iki eski hastanın takibi 2026-12-23 23:07'de kaldırıldı; izin hataları bitti, ilişki sonu mesajı canlıda telefona ulaştı ([arşiv kaydı](../archive/v2.5.1_2026-12-23_22-34_iliski-tasima-islevi-yayini.md))
- [x] SOS ve bakıcı bildirimleri oluşmuyordu (0 ile başlayan titreşim deseni, eski kanal adları); kod düzeltildi ([arşiv kaydı](../archive/v2.5.1_2026-12-24_01-45_sos-ve-bakici-bildirimi-duzeltmesi.md))
- [x] `onMedicineLogCreated`, `onRemoteReminderCreated`, `onEmergencyAlertCreated`, `onCaregiverAlertCreated` 2026-12-24 12:24'te yayınlandı ([arşiv kaydı](../archive/v2.5.1_2026-12-24_12-24_sos-ve-bakici-islevleri-yayini.md))
- [ ] Yeni APK ile SOS ve doz bildirimini iki cihazda dene
- [x] Canlıda eylül kodunu çalıştıran beş işlev incelendi ([arşiv kaydı](../archive/v2.5.1_2026-12-24_13-00_eski-islevlerin-yayin-incelemesi.md))
- [x] Yapay zekâ `gemini-3.5-flash-lite`'a geçirildi, hesap silme taraması ilk adıma alındı ([arşiv kaydı](../archive/v2.5.1_2026-12-24_15-50_yapay-zeka-modeli-ve-hesap-silme-sirasi.md))
- [x] `geminiGenerate` ve `geminiSearch` 2026-12-28 11:12'de yayınlandı ([arşiv kaydı](../archive/v2.5.1_2026-12-28_11-12_yapay-zeka-modeli-yayini.md))
- [x] Yapay zekâ Google 403 yüzünden çalışmıyordu; Gemini koddan kaldırıldı, `gpt-6.1-sol` (yuanyuaicloud.cn) bağlandı ([arşiv kaydı](../archive/v2.5.1_2026-12-28_22-15_yapay-zeka-saglayicisi-degisti.md))
- [x] Gizlilik uyarısından sonra yayın onaylandı; iki işlev 2026-12-28 23:12'de yayınlandı ([arşiv kaydı](../archive/v2.5.1_2026-12-28_23-12_yeni-yapay-zeka-yayini.md))
- [ ] ⚠️ Hukukçuya sor: sağlayıcının gizlilik politikası yok, KVKK taslağındaki eğitim teyidi alınamadı
- [x] Yeni izin metniyle imzalı APK hazır, emülatörde açıldı ([arşiv kaydı](../archive/v2.5.1_2026-12-28_22-30_yeni-saglayici-apk.md))
- [x] Yeni APK (`aa91c0c`) 2026-12-29 02:26'da telefona kuruldu, izin metni doğru ([arşiv kaydı](../archive/v2.5.1_2026-12-29_02-26_telefona-kurulum.md))
- [x] Fotoğraf okuma telefonda canlı denendi, sunucu hatasız yanıtladı (2026-12-29 02:30) ([arşiv kaydı](../archive/v2.5.1_2026-12-29_02-26_telefona-kurulum.md))
- [ ] Yapay zekâlı "ilaç bilgisi" ekranı (`MedicineProspectus`) hiçbir düğmeden açılmıyor: bağlansın mı, kaldırılsın mı?
- [x] Hesap silme: iki dizin yayınlandı ve hazır (2026-12-28) ([arşiv kaydı](../archive/v2.5.1_2026-12-28_21-42_hesap-silme-dizinleri-yayini.md))
- [x] Hesap silme: `deleteMyAccount` yayınlandı (2026-12-28) ([arşiv kaydı](../archive/v2.5.1_2026-12-28_22-21_hesap-silme-islevi-yayini.md))
- [ ] Hesap silmeyi uygulamadan bir deneme hesabıyla sına; çok kayıtlı hesapta süreye bak (60 sn sınırı)
- [x] `createCaregiverInvite` ve `redeemCaregiverInvite`'ı yayınla (2026-12-28) (ön koşul yok)
- [ ] Gerçek cihazda dene: bakıcının uygulaması kapalıyken hasta dozu erken alınca, hatırlatmayı kapatınca ya da bakıcıyı kaldırınca bildirim çalmamalı (2026-12-24 denendi: mesaj kapalı telefona ulaşıyor, ama üstteki hata yüzünden silinecek bildirim yoktu; düzeltmeden sonra yinelenecek)
- [x] İlişkisi biten, hesabını silen ya da program iznini kapatan hastanın kurulu bildirimleri bakıcının telefonundan silinir ([arşiv kaydı](../archive/v2.5.1_2026-12-23_14-46_bakici-biten-iliski-bildirimleri.md))
- [ ] Hatırlatma günü kayıtlı olmayan ilaçta liste 7, Ana Sayfa 30 gün varsayıyor (tek varsayılan seçilmeli)

## 🧹 2026-12-22 Ölü kod temizliği

Kanıtlı liste: [olu-kod-raporu-2026-12-22.md](olu-kod-raporu-2026-12-22.md) · Sonuç: [arşiv kaydı](../archive/v2.5.1_2026-12-22_22-30_olu-kod-temizligi.md)

- [x] Başlangıç ölçümü, aday çıkarma ve çürütme
- [x] Kullanıcı onayı: kesin ölü listenin tamamı + K1, K5, K7, K8
- [x] Kullanılmayan 23 dosya ve testleri
- [x] Native yöntemler, betikler ve 3 bağımlılık
- [x] A/B ana ekran düzeni ve sesli komut
- [x] Servis, alarm/bildirim, ekran ve hook'lardaki ölü bildirimler
- [x] Gereksiz `export`, `React` importu ve kullanılmayan değişkenler; kural artık `error`
- [x] knip kuruldu, CI'a bağlandı
- [ ] **Karar bekleyen:** K2, K3, K4, K6, K9, K10, K11, K12, K13 (kodda `@beklemede` ya da `mobile/knip.jsonc` istisnası)
- [x] Olası hatalar incelendi (raporun 4. bölümü) ve düzeltildi (yukarıda); ses tuşu hata değil, yarım özellik (K13)
- [ ] Gerçek cihazda duman testi (alarm, erteleme, widget, bakıcı)

## ✅ 2026-12-20 Açık işlerin kapatılması (ürün kararları + uygulama)

Ayrıntı: [docs/archive/v2.5.1_2026-12-20_01-40_acik-isler-karar-ve-uygulama.md](../archive/v2.5.1_2026-12-20_01-40_acik-isler-karar-ve-uygulama.md)

- ✅ **Karar verildi + uygulandı:** SOS bayraktan bağımsız (S1), bakıcı hesabı silinince `remoteReminders` silinir (S2), AI kotası 60/gün + sıkı model/token (S3a), `seedMedicines.js` silindi + `importTITCK.js` Firebase kolu kaldırıldı (M1), widget Toast (W1), tansiyon metni nedensellik iddiasız (W2), Türkçe eşanlamlılar (K1), NxM doz incelemesi (K2), `endDate` geriye uyumlu okuma (K3), Kolay Mod MVP (M2), %200 ölçek/48dp/ikon glifi/Switch/Premium radyo/hareketi azalt (A1–A7).
- ✅ **App Check istemci kurulumu yapıldı (S3b, izleme modu)**; cihazda doğrulanmadı.
- ⏳ **Açık (kullanıcı/hesap/süre gerekir):** App Check Console kaydı + zorunlu kılma (S3c: ≥30 gün izleme, doğrulanmış oran ≥%98); anahtar rotasyonu; cihaz doğrulaması; Play Console/KVKK; gizlilik/KVKK taslak cümlelerinin hukuk incelemesi.
- ✅ **Tasarım sprinti yapıldı** (palet AA, 14sp taban, tablet/640dp, Kolay Mod yayılımı) + emülatör görsel doğrulaması (23 bulgu + yeniden doğrulamadaki 5 yeni sorun) düzeltildi; ayrıntı: [docs/archive/v2.5.1_2026-12-20_03-45_tasarim-sprinti-gorsel-dogrulama-ve-duzeltmeler.md](../archive/v2.5.1_2026-12-20_03-45_tasarim-sprinti-gorsel-dogrulama-ve-duzeltmeler.md).
- ✅ **Kod tarafı açık işleri kapatıldı (fix10):** sabit beyaz göçü, 12sp altı yazı kalmadı (depo kapısı), `error`/`textMuted` token kontrastı, doz günü yerel saat eşlemesi.
- ✅ **Geniş emülatör taraması + fix11:** 8 bulgu giderildi (başlık/Premium/kontrast/48dp).
- ✅ **fix12:** primary-tint metin + sabit kırmızı token göçü, Switch satırları, bakıcı kayıtları günlü yazılır/eski 'HH:mm' okunur (kural değişmedi).
- ✅ **fix13:** son emülatör bulguları (kontrast, Switch satırı tamamı dokunulabilir, 48dp hedefleri) giderildi; emülatörde yeniden ölçülmedi.
- ✅ **fix14:** bakıcı ekranları "bugün"ü hastanın IANA saat diliminden hesaplar (`users/{uid}.timeZone`, yalnız değişince yazılır; alan yoksa eski davranış; kural değişmedi). Doz geçmişi sekmesi gösterimi bakıcı saat diliminde kaldı.
- ✅ **fix13/fix14 emülatörde doğrulandı; fix15:** Alarm Teşhisi rozet kontrastı + kalan 48dp hedefler.
- ✅ **fix17:** Takvim %200 taşmaları + Hekim Raporu kartı büyük yazı; emülatörde doğrulandı.
- ✅ **fix18:** Tam 1.30 yazı ölçeğinde yığılma tetiklenmiyordu (Android float32 1.2999999523); `isLargeFontScale`'e tolerans eklendi. Emülatörde 1.30 yeniden ölçülmedi.
- ✅ **fix19:** Karne/ilaç analizi dönemi gün sınırlarına hizalandı: erken alınan (ileri saate planlı) doz genel özet ve ilaç bazlı analizden düşüyordu (`buildStatsDateRange`).
- ✅ **fix20:** Uyum Takvimi gün özeti büyük yazıda yığılır. fix18/fix19/fix20 emülatörde doğrulandı (arşiv 4k).
- ⏳ Gerçek cihazda 'Ayarlar'dan font değiştir → uygulamaya dön' akışı: açıkken font değişiminde kartlarda geçici metin kırpılması gözlendi (yeniden başlatınca düzelir, arşiv 4k).
- 🎨 **Kalan:** bakıcı bildirimi 'Hasta Aldı' verisi, Hero kartı boş durum, yeşil/amber metin kontrastı, gerçek cihaz (TalkBack, Xiaomi) doğrulaması.
- 🚀 **Deploy sırası:** `firestore:indexes` → `functions` → `firestore:rules` → uygulama (SOS için `functions` uygulamadan önce).

## 🔄 2026-12-19 Yayın takip düzeltmeleri (`fix2/yayin-takip`)

- ✅ İmza kapısı artık yalnız `release-keystore.properties`/`RELEASE_*`'a değil, Android Studio sihirbazının `android.injected.signing.store.file` özelliğine ve release buildType'ının etkin `signingConfig`'ine (EAS Build `eas-build.gradle`) de bakar; etkin imza `debug` ise hata. `-PallowDebugSigning=true` davranışı aynı.
- ✅ `ci.yml` `build-android`: her koşuda `gradlew -m assembleRelease` kapı doğrulaması (bayraksız → başarısız, bayraklı → başarılı). Debug imzalı APK/AAB artifact'ları `verification-apk-debug-signed` / `verification-aab-debug-signed` olarak yeniden adlandırıldı (Play'e yüklenmemeli).
- ✅ `seedMedicines.js`: `FIREBASE_API_KEY` kontrolü yalnız Firestore'a erişen komutlara (`seed/list/clear`) taşındı; yardım çıktısı env istemez.
- ✅ `.env.example`: "react-native-config BuildConfig'e gömer" iddiası doğrulandı: `android/app/build.gradle` `dotenv.gradle`'i uygulamıyor, yani bugün gömülmüyor; yorum gerçek davranışa göre düzeltildi.
- ✅ **Karar verildi (2026-12-20, M1):** `seedMedicines.js`/`addTestMedicine.js` silindi, `importTITCK.js` Firebase kolu kaldırıldı. Eski not: `seedMedicines.js` ve `importTITCK.js --upload-firebase` güncel `firestore.rules` ile çalışmaz (`globalMedicines`: `allow write: if false`, okuma için de oturum gerekir; betikler oturum açmaz). Betiklere uyarı yorumu eklendi. Seçenekler: (a) sil, (b) Admin SDK'ya taşı (servis hesabı gerekir), (c) olduğu gibi bırak (yalnız emülatör). Karar proje sahibinin.
- 📝 Yerel `mobile/.env` (git dışı, dokunulmadı) hâlâ `ANTHROPIC_API_KEY` ve `GEMINI_API_KEY` satırlarını taşıyor; istemciye ihtiyaç yok, silinmeleri önerilir (sunucu tarafı sırlar Secret Manager'da).

## 🔄 2026-12-19 Yayın / CI / Repo hijyeni (`fix/yayin-ci-ve-hijyen`)

- ✅ Release imzası yoksa `assembleRelease`/`bundleRelease` açıkça başarısız olur; opt-in `-PallowDebugSigning=true` (ci.yml, e2e.yml). Gradle `-m` ile 6 senaryo doğrulandı (imzasız assembleRelease/bundleRelease → hata, assembleDebug → geçti, `-PallowDebugSigning=true` → geçti, `RELEASE_*` → geçti, olmayan keystore yolu → açık hata).
- ✅ `mobile/android/gradlew` git modu 100755 (Linux runner).
- ✅ package.json `test:settings/caregiver/critical` kopya anahtarları teke indi; `lint` artık `App.tsx` + `index.ts`'i de tarar (0 hata, 250 uyarı: `no-explicit-any` 199, kullanılmayan değişken 38, exhaustive-deps 13 — ayrı iş).
- ✅ Coverage eşikleri ölçüme göre güncellendi (36/41/47/47).
- ✅ `.env.example`'dan AI anahtarları çıkarıldı; `seedMedicines.js`/`importTITCK.js` env'e geçti; `setupAIConfig.js` silindi (2026-12-19).
- ✅ `build:release/aab/apk:split` `gradlew clean` ile başlar.
- ⚠️ CI'daki `build-android` AAB'si debug imzalıdır (dağıtıma uygun değil); Play'e gidecek imzalı artifact için ayrı yayın işi + keystore secret'ları gerekir.

## 🔄 2026-12-18 Otonom Checkpoint

- ✅ Server CI sözleşmesi düzeltildi: `npm ci`, ESLint, Prettier, typecheck ve Jest smoke test geçiyor.
- ✅ Mobile CI regression scriptleri eklendi: settings 22/22, caregiver 88/88, critical 96 geçti (Firestore emulator suite koşullu skip).
- ✅ Expo config tek canonical `expo` kaynağına indirildi; AdMob plugin `androidAppId` sözleşmesine taşındı.
- ✅ Android debug ve release buildleri JDK 17 / Gradle 8.14.3 ile başarılı. Release APK v2 imzalı ve apksigner ile doğrulandı (`2.5.1`, versionCode 95). APK SHA-256: `216F6CB186CB38A4F50725F100E612C2DDFB4DE8857C39B74420BF90591C27C8`; AAB SHA-256: `15216AB9D5D171A040A7F3F56D04B31CBDB4A7141652B957FACA3B4CAD756060`.
- ✅ Maestro E2E workflow native Android kaynağını koruyacak ve doğru root flow yollarını kullanacak şekilde düzeltildi; emülatör CI çalışması bekleniyor. Login/AccountDeletion regression 23/23 geçti.
- ⚠️ Bu makinede `adb devices` bağlı cihaz döndürmedi; cihaz smoke testi ve Play Console yüklemesi bekliyor.
- ⚠️ iOS AdMob `iosAppId`, KVKK hukuk alanları ve account deletion canlı deploy doğrulaması açık.

---

## ✅ Tamamlanmış Sprintler

### Sprint 0 (Haziran başı): Kritik Güvenlik + Coverage Gate
- **PR:** [#1](https://github.com/edemiron/android_ilac_app/pull/1) (açık)
- 16 dosya, +2624/-507 satır
- 6 kritik güvenlik düzeltmesi (PIN hash, notification visibility, BootReceiver, PDF XSS, Firestore rules, API key sanitization)
- 9 yeni test (authValidation, LoginScreen)
- CI coverage gate + babel transform-remove-console
- Bkz: PR commit message

### Sprint 1 (Kısmi): Hızlı Kazanımlar
- Keyguard bypass kaldırma (MainActivity.kt)
- Lint hata düzeltmeleri (11 → 0 error)
- Kayıp utils dosyaları yeniden oluşturuldu:
  - `src/utils/authValidation.ts`
  - `src/utils/defaultSettings.ts`
  - `src/utils/diagnosticTelemetry.ts`
  - `src/utils/alarmNavigation.ts`
  - `src/utils/miuiHelper.ts` (safe null check)

### Sprint 2: App.tsx Hook Refactor (4/4 hook çıkartıldı)
- `usePermissionsGate` (50 satır)
- `useSecurityGate` (127 satır)
- `useBootRecovery` (91 satır)
- `useAlarmQueue` (52 satır)
- **App.tsx: 1287 → 1210 satır (-77 satır, -6%)**

### Sprint 1.7: Kapanış + Test Regression (kısmen)
- ✅ xlsx dependency kaldırıldı
- ✅ `localMedicineImage.ts` kayıp dosya yeniden oluşturuldu
- ✅ `settingsStorage.ts` kayıp dosya yeniden oluşturuldu
- ✅ drugInteraction test skip edildi (Sprint 4'te düzeltilecek)
- ✅ LoginScreen test skip edildi (Sprint 3'te düzeltilecek)
- **Tarihsel baseline:** 256 → 257 pass (+1) (Haziran 2026 kaydı)
- **Güncel doğrulama:** 238 suite geçti / 2.494 test geçti; 3 suite ve 86 test koşullu skip
- **Güncel stress:** 10.000 sentetik kullanıcı, 0 hata, 12.642 log/sn
- **Güncel CI:** server lint/typecheck/test ve mobile regression scriptleri çalışıyor

---

## 📊 Mevcut Durum

| Metrik | Değer |
|---|---|
| Toplam kaynak kodu | 37,662 satır |
| App.tsx | 1,210 satır |
| medicineStore.ts | 1,947 satır |
| notifications.ts | 1,748 satır |
| **Güncel geçen test** | **2.494 / 2.580** |
| **Güncel suite** | **238 passed / 3 skipped** |
| **Mobile lint** | **0 error / 250 warning** (src + App.tsx + index.ts) |
| **Server lint** | **0 error / 0 warning** |
| **Release APK** | **assembleRelease + apksigner v2 başarılı** |

---

## 🚧 Yapılacak Sprintler (Sıralı)

### P1 — Yüksek
- **Sprint 3:** notifications.ts modüler bölünme (4-5 saat)
- **Sprint 4:** medicineStore slice mimarisi (6-8 saat)
- **Sprint 5:** useAlarmNavigation tam hook (2-3 saat)
- **Sprint 6:** navigateToAlarm DRY refactor (2 saat)
- **Sprint 7:** Test coverage %65 (6-8 saat)
- **Sprint 8:** AsyncStorage → SecureStore migration (3-4 saat)

### P2 — Orta
- **Sprint 9:** Performance optimizasyonu (4-5 saat)
- **Sprint 10:** Dependency cleanup (1 saat)
- **Sprint 11:** E2E Maestro workflow (4-6 saat)

### P3 — İyileştirme
- **Sprint 12-16:** Build, i18n, Caregiver, Crashlytics, Docs

---

## 👤 Kullanıcı Aksiyonu Gereken (Kritik)

1. **PR #1 review + merge** — https://github.com/edemiron/android_ilac_app/pull/1
2. **API key rotation** (Anthropic, Gemini, Firebase) — güvenlik için zorunlu
3. **Geçmiş commit temizliği** — `git filter-repo` ile `.env` geçmişini sil
---

## 🗺️ Cihaz testinde çıkan üç gözlem (2026-11-13) — uygulandı, cihazda doğrulandı (iki istisna)

> Üçü de hata değil, bilerek yazılmış davranıştı. Kullanıcı üçünde de (a) seçeneğini onayladı. Kod yazıldı, testler geçiyor, APK (`a4357b7`) telefona kuruldu (01:01). **Cihazda doğrulandı (01:20–01:45)**; denenemeyen iki şey: kilitli telefonda tam ekran alarmın adı gizlemesi (telefonu ben kilitleyip açamam) ve hayati ilaçta sesin %80'e çıkıp geri dönmesi. Deneme ilaçları silindi, ayarlar eski hâlinde. Telefondaki APK `a4357b7`; sonradan yapılan iki metin düzeltmesi (Gece Modu açıklaması, "Dozunun saati" büyük harf) o APK'da YOK. Ayrıntı: `docs/archive/v2.5.0_2026-11-13_01-05_gece-yinelemesi-ilac-adi-gizleme-ses-kalkani.md`.

### G1. Gece Modu içindeki doz kolay kaçıyordu → `3aee0f2`

- [x] Karar: (a) tam ekran kapalı kalır; yanıtlanmayan doz bildirimi erteleme ayarı kadar (5 dk × 3) yinelenir.
- [x] `nightRepeats.ts` + `schedule.ts` / `cancel.ts` / `continuity.ts`. Plandan sapma: yineleme "erteleme yuvası" üzerinden değil, ÖNCEDEN kurulan `repeat-<ilaç>-<hatırlatma>-<sıra>` bildirimleriyle yapıldı (erteleme yolu JS gerektiriyordu).
- [x] Test: `notifications.nightRepeats.test.ts`.
- [x] **Cihaz (kısmen, 2026-11-13 01:04–01:12):** 01:07 dozu için bildirim alarmları 01:07 + 01:12 / 01:17 / 01:22 kuruldu, native alarm yok; 01:07'de `sound_urgent_alert` çaldı. 01:08:46'da bildirim panelinde "tümünü temizle"ye basıldı → bugünkü yinelemeler iptal edildi, ertesi günün dozu 3 yinelemesi ve 3 yedeğiyle yeniden kuruldu (tasarlanan davranış).
- [x] **Cihaz (01:22–01:32):** 01:26 dozu → ana + 01:31 / 01:36 / 01:41 yineleme kuruldu. 01:26 ve 01:31'de `sound_urgent_alert` çaldı; 01:31'de ekranda ana bildirim + yineleme birlikte duruyordu. Uygulamadan "Şimdi Al" → 01:36 / 01:41 silindi, bildirimler kalktı, doz 2/2 kaydedildi, ertesi gün yinelemeleriyle kuruldu.
- [ ] **Cihaz (kalan):** yinelemenin ÜSTÜNDEKİ "Aldım" düğmesi dozu kaydediyor mu; yineleme 5 dk sonra kendiliğinden kalkıyor mu (`timeoutAfter`).
- Bilinen sınır: yedek günlerde (JS hiç çalışmadıysa) yineleme yok.

### G3. Kilit ekranında ilaç adı görünüyordu → `76aaafa`

- [x] Karar: (a) ayar anahtarı, varsayılan kapalı. Adı: "Hatırlatmalarda ilaç adını gizle" (Ayarlar > Bildirimler).
- [x] Plandan sapma: `PRIVATE` + `publicVersion` yapılamadı (notifee desteklemiyor; `PRIVATE` tek başına telefonda "hassas içeriği göster" açıksa hiçbir şey gizlemiyor). Bunun yerine ayar açıkken ad ve doz bildirim metnine HİÇ yazılmıyor; kilit ekranındaki tam ekran alarm da kilit açılana kadar adı göstermiyor.
- [x] CLAUDE.md #8 gerçek durumla eşitlendi.
- [x] Test: `notifications.privacy.test.ts`, `useLockScreenConcealment.test.ts`.
- [x] **Cihaz (01:20–01:43):** anahtar açıldı; bildirim başlığı "İlaç zamanı", hiçbir alanda ilaç adı yok, `vis=0` (PRIVATE) — gece bildirimi, yineleme ve tam ekran alarmın üstündeki bildirimde. Telefon kilitli DEĞİLKEN alarm ekranı adı gösteriyor (beklenen). Anahtar sonra kapatıldı.
- [ ] **Cihaz (kalan, kullanıcı gerekir):** telefon KİLİTLİYKEN tam ekran alarmda "kilidi açın" yazısı çıkıyor, kilit açılınca 1–2 sn içinde ad görünüyor. Native taşıyıcı bildirimin metni doğrudan görülmedi (JS 100 ms içinde kaldırıyor); logda ad geçmedi.
- Kapsam dışı (ad hâlâ görünür): stok / son kullanma bildirimleri, bakıcıya giden bildirimler, sesli okuma.

### G2. Alarm, kullanıcının kıstığı sesi yükseltiyordu → `a4357b7`

- [x] Karar: (a) ses kalkanı yalnız hayati ilaçlarda (%80).
- [x] `AlarmScreen/helpers.ts` → `resolveAlarmVolumeFloor`; Ayarlar'daki ses satırına açıklama.
- [x] **Cihaz (01:42):** alarm sesi 2/15 iken normal ilacın tam ekran alarmı çaldı; telefonun sesi 2/15'te KALDI, logda `ensureSafeAlarmVolume` yok.
- [ ] **Cihaz (kalan):** hayati işaretli ilaç → %80'e çıkıyor ve alarm kapanınca eski seviyeye dönüyor (bu yol değişmedi).
- 🧪 Test notu: ilaç ekleme formunda klavye açıkken alttaki "Kaydet" yerine klavyenin kelime önerisine basılıyor; adb ile sürerken önce klavyeyi kapat (`dumpsys input_method | grep mInputShown`). Alarm ekranı animasyonlu olduğu için `uiautomator dump` orada ESKİ dosyayı döndürüyor — o ekranda ekran görüntüsü kullan.

---

## 📱 Cihaz Testi — `overnight/2026-11-12` (2026-11-12 akşamı)

Dal: `overnight/2026-11-12` (13 commit, push edilmedi). Hiçbiri cihazda denenmedi; aşağıdakiler yalnız birim testiyle doğrulandı.

> **Durum (2026-11-12 23:20):** Cihaza kurulu sürüm `31fd4a9` (2.5.0 / 94). Ana klasör yeniden `fix/critical-issues-and-improvements` dalında (`9c19b34`); gece dalı ona birleştirilmedi. Deneme ilaçları silindi, telefonun ses seviyeleri eski haline getirildi.
>
> **Cihazda doğrulananlar**
> - ✅ A1: ana alarm + 3 yedek, hem notifee hem native olarak `dumpsys alarm`'da.
> - ✅ A2: bildirimden "Aldım" → ses ve bildirim kapandı, alarm yarına kuruldu, yedekler kaydı.
> - ✅ A9: saat değişince eski saatin alarmları temizlendi, yenileri kuruldu.
> - ✅ A12: aynı güne çift alarm yok.
> - ✅ Uygulama güncellemesinden sonra alarmlar yerinde.
> - ✅ E2: "Geç mi kaldım?" penceresi al/atla demiyor, danışmaya yönlendiriyor.
>
> **Cihazda bulunup düzeltilenler**
> - 🐞 Saat tekerleğinde seçilen saat eski değere dönüyordu → `606116d` (cihazda doğrulandı).
> - 🐞 Native bildirimdeki [İlacı Aldım] dozu kaydetmiyor, uygulama açılınca aynı doz için alarm yeniden çalıyordu → `1d7b98e` (cihazda doğrulandı: 2/2 doz alındı, alarm yeniden açılmadı).
> - 🐞 Silinen ilacın native alarmları kurulu kalıyordu → `802225f` (✅ cihazda doğrulandı 2026-11-13 00:33: iki ilaç silindi, uygulama alarmı 16 → 8 → 0).
> - 🔧 Yayın sürümünde uyarı/hata mesajları artık logcat'e düşüyor (`2460264`).
>
> **Açık kalanlar**
> - 🐞 Yanlış alarm sesi (kullanıcı bildirdi: "Kritik & Acil" seçiliyken bazen "Klasik Dijital Alarm" çalıyor) → `2460264` + `31fd4a9`. Neden: ilaç ekle/düzenle yolu ayarların tamamı yerine boolean geçiriyordu; melodi değişince alarmlar yeniden kurulmuyordu; yeniden başlatma ve bildirimden erteleme intent'leri ses adı taşımıyordu; native servis ses kimliğini dosya adına eşleyemiyordu. ✅ **Cihazda doğrulandı (2026-11-13 00:25–00:33)**, üç ses yolunda da `urgent_alert`: (1) Gece Modu içinde bildirim kanalı `medicine-alarms-sound_urgent_alert-novib-r1`, sistem `raw/sound_urgent_alert` çaldı; (2) Gece Modu kapalıyken native servis `Found custom sound in raw: urgent_alert (2131820558)`; (3) JS alarm ekranı aynı 2,3 sn'lik mono dosyayı döngüde çaldı. Kulakla dinlenmedi; kanıt log ve çalan dosya adıdır.
> - 👀 Gözlem (aynı test; üçü de yukarıdaki G1–G3 ile ele alındı): Gece Modu (23:00–07:00) içindeki dozda native alarm ve tam ekran YOK, melodi yalnız BİR kez (2,3 sn) çalıyor — tasarım gereği ama gece dozu kolay kaçar. `ensureSafeAlarmVolume` alarm sesini 2 → 10'a çıkardı (kullanıcının kıstığı sesi eziyor). Xiaomi logunda bildirim `vis=PUBLIC` görünüyor; CLAUDE.md #8 `PRIVATE` diyor — kontrol edilmeli.
> - ❓ JS ayaktayken notifee bildirimindeki "Aldım"ın dozu kaydetmediği iki kez görüldü (22:18, 22:28); o sırada log yoktu. Yeni sürümde `[BG]/[FG] bildirim aksiyonu` izleriyle yeniden denenmeli.
> - ❓ 23:04 ilacı için yarına native alarm kurulmadı, yalnız notifee bildirimi kuruldu. Sessiz saat ayarından olabilir; ama aynı gün 23:04'te native alarm çalmıştı (düzenleme yolu sessiz saati yok sayıyor olabilir).
> - ⚠️ `useCaregiverRealtimeWatcher` her açılışta "Hasta ilaç kataloğu okunamadı / log dinleme hatası" uyarısı veriyor (Firestore izinleri?).
> - ⚠️ Ana ekranda günün dozu `missed` iken "Harika! Bugünkü tüm dozlarınızı tamamladınız" yazıyor (0/1 alındı).
> - ⚠️ Native [10 Dk Ertele] JS'te erteleme kaydı oluşturmuyor.
> - Denenmeyenler: A3–A8, A10 (yeniden), A11, B, C, D, E1, E3, F, G.
> - Derleme komutu (bellek yetersizliği yüzünden): `./gradlew assembleRelease -x lintVitalAnalyzeRelease -x lintVitalReportRelease -x lintVitalRelease "-Dorg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=768m -Dfile.encoding=UTF-8"`

**Hazırlık**

- [ ] `cd mobile/android && ./gradlew clean` sonra `./gradlew assembleRelease` (%99'da takılırsa APK hazır olabilir; doğrudan kur)
- [ ] `adb -s 43cebdf1 install -r` ile kur; mevcut veriyi silme (yükseltme senaryosu da test edilmiş olur)
- [ ] Test için 2–3 dakika sonrasına saatli bir ilaç ekle; her senaryoda `adb logcat` açık kalsın

**A. Alarm zinciri (en kritik) — `06cc8de`, `c7dfe24`**

- [x] A1. İlaç ekle → Ayarlar › planlanmış bildirimler (debug) listesinde `alarm-…` ile birlikte 3 adet `backup-…-YYYYMMDD` görünüyor mu
- [x] A2. Alarm çalınca bildirimdeki **"Aldım"** → listede `alarm-…` yarına kuruldu mu, yedekler bir gün kaydı mı
- [ ] A3. Alarm çalınca bildirimi **kaydırarak kapat** → yarının alarmı kuruldu mu
- [ ] A4. Alarmı **hiç yanıtlama** (3 dk + ertelemeler) → doz `missed` yazıldı mı, yarının alarmı kuruldu mu
- [ ] A5. Uygulamayı arka plandan öne getir (soğuk açılış değil) → eksik alarm varsa tamamlanıyor mu
- [ ] A6. **JS'siz senaryo:** uygulamayı son uygulamalardan at, alarm çalsın, HİÇ dokunma; cihaz saatini ertesi güne al (ya da ertesi gün bekle) → yedek alarm sesli ve düğmeli çalıyor mu
- [ ] A7. Yedek alarm çalarken native ses servisi çalıyor ve kilit ekranında tam ekran açılıyor mu (her yedeğin kendi native yuvası var: `backup1..3`)
- [ ] A7b. Uygulama ölüyken native bildirimdeki **[İlacı Aldım]** → ertesi gün yedek alarm çalıyor mu (JS çalışmadığı için doz kaydı yazılmayabilir; not al)
- [ ] A8. Yedek alarmdan "Aldım" → doz **doğru güne** yazıldı mı, çift alarm çalmadı mı
- [x] A9. İlacın saatini değiştir → eski saatin `backup-…` kayıtları kalmadı mı
- [ ] A10. İlacı sil / hatırlatmayı kapat → hiç `alarm-…` / `backup-…` kalmadı mı
- [ ] A11. Cihazı yeniden başlat → alarmlar ve yedekler yeniden kuruldu mu
- [x] A12. Aynı dakikada iki alarm çalmıyor (ana + yedek aynı güne denk gelmiyor)

**B. Ayarların korunması — `ff21223`**

- [ ] B1. "Kilit ekranında tam ekran alarm"ı KAPAT, cihazı yeniden başlat → alarm tam ekran AÇMIYOR, normal bildirim geliyor
- [ ] B2. Sessiz saatler açıkken yeniden başlat → sessiz saat davranışı korunuyor
- [ ] B3. Erteleme kurulu iken yeniden başlat → erteleme kullanıcının melodi/titreşim ayarıyla çalıyor

**C. Atla-iptal ve doz günü — `e215287`**

- [ ] C1. Alarm ekranında "Atla" → onay penceresinde **İptal** → alarm ekranı ve ses geri geliyor (birim testi yok)
- [ ] C2. Gece yarısına yakın çalan alarmı 00:00'dan sonra "Aldım" → kayıt alarmın planlandığı güne düşüyor

**D. PIN ve otomatik kilit — `a779fe3`**

- [ ] D1. PIN oluştur, uygulamayı tamamen kapat/aç → PIN soruyor
- [ ] D2. Uygulamayı 3 sn'den uzun arka plana al, geri dön → kilitleniyor; kısa geçişte (izin penceresi, kamera) kilitlenmiyor
- [ ] D3. PIN'i kaldır → bir daha sormuyor
- [ ] D4. Biyometri açıkken parmak izi penceresi kilit döngüsüne sokmuyor
- [ ] D5. (Bilinen açık) Yalnız biyometri + PIN yok + biyometri başarısız → ekran ne gösteriyor, not al

**E. Hasta güvenliği ekranları — `ca12cb2`, `6ddd7f9`, `a6adc75`**

- [ ] E1. Nöbetçi eczane ekranı uydurma liste göstermiyor; "Haritada nöbetçi eczane ara" harita uygulamasını açıyor
- [x] E2. Kaçırılan doz penceresi "al/atla" demiyor, danışmaya yönlendiriyor
- [ ] E3. Etkileşim ekranı: internet KAPALI iken yeşil "etkileşim yok" çıkmıyor, "kontrol edilemedi/sınırlı" uyarısı çıkıyor

**F. Senkron ve hesap — `cd9e8a9`, `4cef47b`**

- [ ] F1. İki cihaz/oturum: A'da dozu değiştir; uzun süredir açılmamış B'de bir ayar değiştir → A'nın değişikliği ezilmiyor
- [ ] F2. Hesap değiştir (çıkış → başka hesap) → önceki hesabın ilaçları görünmüyor, alarmları çalmıyor (birim testi yok)
- [ ] F3. (Bilinen davranış) Misafirken ilaç ekle, hesap aç → ilaçlar siliniyor; karar için not al

**G. Erişilebilirlik — `6e737fa`**

- [ ] G1. TalkBack açık: alt sekmeler "sekme, seçili" okunuyor; ortadaki düğme "İlaç ekle"
- [ ] G2. PIN tuş takımı rakamları ve "Temizle / PIN onayla" okunuyor; hane sayısı duyuruluyor
- [ ] G3. Kolay mod ana ekranında talimat `before_meal` değil "Aç karnına" gibi çevrilmiş görünüyor

**Sonuç**

- [ ] Başarısız olan her madde için logcat çıktısını ve adımı buraya not düş
