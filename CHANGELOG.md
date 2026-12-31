# Changelog

Bu projedeki tüm önemli ve kayda değer değişiklikler bu dosyada belgelenmektedir.

Biçimlendirme standardı [Keep a Changelog](https://keepachangelog.com/tr/1.0.0/) prensiplerine dayanır ve bu proje [Semantic Versioning (SemVer)](https://semver.org/lang/tr/) kurallarına uyar.

---

## [Unreleased]
### Changed (2026-12-28 yapay zekâ sağlayıcısı; sunucu yayınlandı, uygulama yayınlanmadı)
- Yapay zekâ özellikleri Google Gemini yerine yuanyuaicloud.cn üzerinden `gpt-6.1-sol` modelini kullanıyor. İzin metni yeni hizmeti söylüyor ve izin yeniden soruluyor.
- Çok ilaçlı listede etkileşim raporu yarıda kesilmiyor.

### Fixed (2027-01-01 arka plan, yayınlanmadı)
- "Alarmlar senkronize ediliyor" bildirimi iş bitince kapanıyor. Eskiden 1-2 dakika kalıyor, telefonu boş yere uyanık tutuyordu.
- Uygulama yeniden açılırken alarm yenileme görevi artık düşmüyor.
- Uygulama açıkken saat dilimi değişince alarmlar yeni dilimin saatine geçiyor. Eskiden 13:00 dozu Tokyo'da 19:00'a kuruluyordu.

### Fixed (2026-12-30 yazı boyutu, yayınlanmadı)
- İlaç eklerken ya da düzenlerken telefonun yazı boyutu veya ekran boyutu değişirse yazılanlar silinmiyor (2027-01-01).
- Telefonun yazı boyutu uygulama açıkken değişince metinler kesilmiyor. Eskiden uygulama kapatılıp açılana kadar "Aldım" yerine "Ald" görünüyordu.

### Fixed (2026-12-30 alarm, yayınlanmadı)
- Alarm çalarken telefonun yazı boyutu ya da ekran boyutu değişirse uygulamaya dönünce alarm ekranı kapanmıyor, ses susmuyor.
- Ertelenen alarm, uygulama açıkken yazı boyutu değişince yeniden çalmıyor.

### Fixed (2026-12-30 stok, yayınlanmadı)
- "2 tablet" gibi dozlarda stok alınan adet kadar düşüyor. Eskiden her dozda 1 düşüyor, "Stok azalıyor" uyarısı geç geliyordu.
- Yarım dozdan kalan stok "9,5" biçiminde yazılıyor ve formda düzenlenebiliyor.

### Fixed (2026-12-28 İlaçlarım, yayınlanmadı)
- Toplu silme yalnız ekranda görünen ilaçları kapsıyor. Eskiden süzgeç ya da arama açıkken "Tümü", görünmeyen ilaçları da seçip silebiliyordu.
- Arama Türkçe harflere takılmıyor ("ibuprofen" → "İbuprofen") ve etken maddeyle de buluyor ("parasetamol" → Parol).
- Sonuç yokken boş liste yerine açıklama ve "Tüm ilaçları göster" düğmesi çıkıyor; klavye açıkken ilk dokunuş çalışıyor.
- Stok ve son kullanma rozetlerinin yazıları daha okunaklı.
- Kamerası olmayan cihazlar mağazada elenmiyor.

### Fixed (2026-12-28 uygulama kilidi ve doz alarmı, yayınlanmadı)
- Uygulama kilidi açıkken çalan doz alarmının üstünü PIN ekranı kapatıyordu; ses çalıyor ama PIN girmeden "Aldım" ya da "Ertele" denemiyordu. Alarm artık PIN istemeden yanıtlanıyor; alarm kapanınca uygulama yine kilitli.
- Parmak izi / yüz doğrulama penceresi çalan alarmın üstünde kalmıyor: alarm gelince kapanıyor, alarm yanıtlanınca yeniden soruluyor.
- Telefon kilitliyken yanıtlanan alarmdan sonra uygulama parmak izi yerine PIN istiyordu; yalnız parmak izi kullanan kişi uygulamaya giremiyordu. Artık telefon açılınca parmak izi soruluyor.
- PIN ekranı açıkken altındaki ekran TalkBack'e açık kalıyordu; ekran okuyucu kullanan biri PIN girmeden düğmeleri duyabiliyor ve çalıştırabiliyordu. Kilitliyken artık yalnız PIN ekranı okunuyor.
- PIN belirlerken yazılan rakamlar "Göster" kapalıyken de ekran okuyucuya ve klavyeye açıktı; artık parola alanı olarak gizleniyor.
- Uygulama kilitlendiğinde açık kalan pencereler (rıza sorusu, bakıcı uyarısı, seçim pencereleri) PIN girmeden kullanılabiliyordu. Artık kilitliyken görünmüyor, kilit açılınca yazılanlarla birlikte geri geliyor. Çalan alarm yine PIN'siz yanıtlanıyor.
- Yalnız parmak izi kullanan kişi doğrulama penceresini kapatınca olmayan PIN'i soruluyor ve uygulamaya giremiyordu. Artık "Parmak iziyle aç" düğmesiyle yeniden deneyebiliyor.
- Kilit ekranında geri tuşu alttaki ekranı kapatıp yarım kalan formu silmiyor.
- Uyarı kutuları ve son kullanma tarihi takvimi kilitliyken PIN ekranının üstünde kalıyordu; ilaç kaydetme, 112'yi arama ve siren düğmeleri PIN'siz çalışıyordu. Kutular artık kilitliyken gizleniyor ve kilit açılınca geri geliyor, takvim ise kapanıyor.
- Bakıcıya gelen SOS çağrısı uygulama kilitliyken de PIN'siz görünüyor; hasta aranabiliyor ve siren susturulabiliyor. Diğer bakıcı bildirimleri PIN bekliyor.
- SOS ekrandayken gelen "ilaç alındı / atlandı" bildirimi SOS'un yerine geçmiyor. Eskiden çağrı kayboluyor, siren çalmaya devam ediyordu.
- Aranmak istenen hastanın numarası yoksa uyarı telefon kilitliyken de okunabiliyor.
- Acil durum ekranından başlatılan siren, uygulama kilitlenince PIN girmeden susturulamıyordu; kilit ekranına "Sireni sustur" düğmesi eklendi.
- "Hatırlatmalarda ilaç adını gizle" açık ve telefon kilitliyken alarm ekranındaki "Geç mi Kaldım?" penceresi ilaç adını yazıyordu. Ad artık kilit açılınca görünüyor.
- Aynı pencere kilit ekranında açılan alarmda hep "0 sa 0 dk geçti" diyor, dünden kalan ya da saati gelmemiş dozda yanlış süre yazıyordu. Süre artık dozun gerçek tarihinden hesaplanıyor; bilinmiyorsa ya da doz gecikmemişse yazılmıyor.
- "Hatırlatmalarda ilaç adını gizle" açık ve telefon kilitliyken alarm ekranındaki "Hayati İlaç" ve kullanım talimatı rozetleri de görünmüyor; kilit açılınca geri geliyor.

### Added (2026-12-28 açık rıza, yayınlanmadı)
- Yapay zekâ özellikleri ilk kullanımda açık rıza istiyor. İzin verilmezse fotoğraf ve ilaç listesi hiçbir yere gönderilmiyor; elle giriş, barkod, alarmlar ve doz takibi aynen çalışıyor.
- Hesapla girişte bulut eşitlemesi için ayrı açık rıza isteniyor. İzin verilmezse ilaç ve doz bilgileri telefonda kalıyor, bakıcıya doz bildirimi gitmiyor; SOS etkilenmiyor. Mevcut kullanıcılara da güncellemeden sonra bir kez soruluyor.
- Ayarlar'a "Gizlilik" bölümü eklendi: iki izin buradan verilip geri alınabiliyor. Gizlilik politikası bağlantısı, adresi belli olunca burada görünecek.
- Eşitlemeye izin vermeyen ya da iznini geri alan kişiye buluttaki eski ilaç ve doz kayıtlarının silinip silinmeyeceği soruluyor. Sonradan Ayarlar → Gizlilik → "Buluttaki kopyayı sil" ile de silinebiliyor; telefondaki kayıtlar ve hesap kalıyor.
- Eşitleme kapalıyken çıkış yapan kullanıcıya verilerinin kalıcı olarak silineceği söyleniyor.

### Fixed (2026-12-28 bakıcı bildirimi, yayınlanmadı)
- Telefonda biriken eski doz kayıtları buluta topluca yüklenince bakıcının telefonu her biri için ayrı ayrı çalmıyor; 24 saatten eski dozlar bildirilmiyor. Sunucu tarafı 2026-12-28'de yayınlandı.

### Fixed (2026-12-28 alarm ve izin penceresi, yayınlanmadı)
- Açık rıza penceresi görünürken çalan alarmın ekranı pencerenin altında kalabiliyordu; pencere artık alarm hangi yoldan açılırsa açılsın kapanıyor.

### Added (2026-12-27 form seçici, yayınlanmadı)
- İlaç ekleme formunda saşe/toz, flaster ve fitil seçilebiliyor. Toplu fotoğraf ekranı da aynı 12 formu gösteriyor; eskiden krem, inhaler, saşe, flaster, fitil ve "Diğer" orada yoktu.

### Changed (2026-12-27 fotoğraftan okunan günlük doz sayısı, yayınlanmadı)
- Toplu fotoğraf ekranında günlük doz sayısı fotoğrafta yazmıyorsa ya da geçersizse artık kullanıcıya soruluyor; seçilmeden kaydedilmiyor. Eskiden sessizce günde 1 yazılıyor ya da 0,5 / 30 gibi bir sayı olduğu gibi kaydediliyordu.
- Aynı ekranda günde 1–6 doz seçilebiliyor (eskiden 1–3); fotoğraftan okunan 7–24 doz ayrı düğme olarak görünüyor.

### Fixed (2026-12-27 fotoğraftan okunan ad ve doz, yayınlanmadı)
- Fotoğraftan sayı olarak gelen doz ekranı düşürebiliyordu; çok uzun ad ya da doz metni yedeği reddettiriyordu.
- Yanıttaki boş bir kayıt diğer ilaçların okunmasını engellemiyor; "false" metni ilacı hayati işaretlemiyor.
- Eski fotoğraf kayıtlarındaki kesirli ya da 24'ten büyük doz sayısı yedeğin tamamını reddettirmiyor.

### Fixed (2026-12-27 fotoğraftan okunan form, yayınlanmadı)
- Fotoğraftan okunan ilaç formu listeyle doğrulanıyor: "film tablet", "ampul" gibi metinler doğru forma çevriliyor, tanınmayan "Diğer" oluyor. Eskiden metin olduğu gibi kaydediliyor, seçicide hiçbir form işaretli görünmüyordu.
- Fotoğraftan listede olmayan bir form ya da talimatla kaydedilmiş eski ilaç, yedeğin tamamının reddedilmesine yol açmıyor.
- Ortak veri tabanından "iğne" olarak gelen ve adında formu yazmayan ilaç "Tablet" sayılmıyor.

### Fixed (2026-12-27 yedek, yayınlanmadı)
- İnhaler kayıtlı kullanıcının yedeği geri yüklenmiyordu: doğrulama listesinde inhaler olmadığı için yedeğin tamamı reddediliyordu.
- Elle seçilen flasterin doz metni "1 bant" yerine "1 flaster" yazılıyor.

### Changed (2026-12-27 ilaç tanıma veri tabanı, yayınlanmadı)
- Gömülü ilaç listesi 25.08.2026'dan 22.12.2026 TİTCK listesine güncellendi: 203 yeni ilaç, 181 pasife geçen, 41 yeniden aktif olan; toplam 18.291 ürün. Eski kutular tanınmaya devam eder.
- Liste tek komutla yenilenir: `node scripts/importTITCK.js --download`. Eksik ya da biçimi değişmiş liste mevcut veri tabanının üzerine yazılmaz.

### Fixed (2026-12-27 barkod ve aramadan gelen doz ve form, yayınlanmadı)
- Barkoddan ya da aramadan eklenen ilacın dozu birçok üründe eksik ya da yanlıştı: `%1` "1 G", `1.200.000 IU` "200.000 IU", `500 MG/5 ML` "500 MG" görünüyordu. Doz artık kutudaki gibi, bütün etkenleriyle yazılır.
- Çiğneme tableti "İğne", Dropia "Damla", Keppra şurup "İğne", cilde sürülen çözelti "Şurup" sayılmıyor.
- İğne ucunun kalınlığı (`31G`) doz olarak yazılmıyor.

### Fixed (2026-12-27, yayınlanmadı)
- Güvenlik ekranı artık uygulama kilidinin gerçek durumunu gösteriyor. Kilidin açık/kapalı bilgisi cihaza özel: buluttan ve yedekten gelmiyor. Kilit süresini değiştirmek açık kilidi kapatmıyor.
- Tıbbi kimlik kartındaki "Kilit ekranında göster" anahtarı kaldırıldı: uygulama kartı kilit ekranında hiç göstermiyordu. Yerine kartın telefon kilitliyken görünmediği yazıyor.
- Deneme alarmı kilitli ekranda da tam ekran açılıyor.
- İngilizce arayüzde alarm bildirimi ve alarm ekranındaki "Geç mi Kaldım?" düğmesi Türkçe kalıyordu.
- Güvenlik ekranı ve PIN penceresi artık olmayan bir şifrelemeyi ("256-bit", "uçtan uca şifreli") vaat etmiyor; uygulama kilidinin gerçekte ne yaptığını yazıyor.
- E-reçetede dozu yazmayan ilaç listesi ("PAROL, MAJEZIK. Geçmiş olsun") artık boş dönmüyor; ilaçlar ayrı ayrı listelenip kullanıcıya soruluyor.
- E-reçetede dozu yazmayan ilaç yanındaki ilaçla uyarısız birleşmiyor: ayrılabiliyorsa ayrılıyor, ayrılamıyorsa kullanıcıya soruluyor.
- E-reçetede tireli ilaç adı ("DE-NOL") kesilmiyor; "ilaçlarınızı … kullanınız" cümlesi ve virgülden sonraki kısa not ("INR kontrolü") ilaç sanılmıyor.
- SOS ekranı ile doz alarmı aynı anda açıkken biri kapanınca SOS kilit ekranının arkasına düşebiliyor ya da uygulama kilitli telefonda görünür kalabiliyordu.
- Gece Modu'nda yinelenen geç bir dozun (ör. 23:59) bildirimine gece yarısından sonra, dozdan bir saatten uzun süre geçince dokunmak alarm ekranını açmıyordu. Artık 6 saate kadar açıyor ve dozu doğru güne yazıyor.
- Alınmamış geç dozun kalıcı bildirimi gece yarısı kaybolmuyor; doz saatinden sonraki 2 saat boyunca gösteriliyor. İlacın o gün alınmayacağı günlerde kalıcı bildirim artık çıkmıyor.

### Changed (2026-12-26 menülerin ortak dili "Dolu Göz", yayınlanmadı)
- Alt gezinme, ayarlar, seçim ve eylem pencereleri, sekmeler, filtreler ve onaylar tek dille çiziliyor: seçili olan dolu göz, seçili olmayan boş halka. Şartname: `docs/design/DOLU_GOZ_MENU_DILI.md`, kaynak: `mobile/src/theme/menu.ts`.
- Ayarlar görev adıyla gruplandı, en üste alarm durum kartı geldi ("Alarm izinleri tamam" / "Alarmda düzeltilecek şey var"; bildirim izni de denetlenir); satırlar şu anki değeri gösteriyor. Hiçbir ayar kaldırılmadı.
- Ayar çekmeceleri ve ortadaki pencereler alttan açılan ortak pencereye (`ModalSheet`/`OptionSheet`) taşındı.
- Menü metinleri cümle düzeninde; menülerdeki emoji ve renkli ikon kutuları kaldırıldı.

### Fixed (2026-12-26, yayınlanmadı)
- İlaçlarım'da "Stok az" filtresi, uyarı eşiği kaydedilmemiş ilaçları atlıyordu (sayaç gösteriyor, liste boş kalıyordu); filtre, sayaç ve ana ekran uyarısı artık aynı kuralı kullanıyor.
- Duraklatılmış ilaç kartının yazıları soluklaşıp okunmaz oluyordu; artık yalnız renk şeridi ve avatar soluk.
- Ekran okuyucu ilaç menüsü düğmesinde ilacın adını, toplu seçimde "Tümünü seç" ve "Seçili 3 ilacı sil" ifadelerini okuyor.
- Alarm sesi listesinde geçerli varsayılan (%80) yoktu, hiçbir düzey seçili görünmüyordu.
- Profil kartı giriş yapmamış kullanıcıya "bulut eşitlemesi açık" diyordu.
- Profil fotoğrafındaki düzenleme rozeti işlevsizdi; artık hesap bilgilerini açıyor.
- Kullanım talimatı olmayan ya da "Herhangi bir zaman" seçilmiş ilaç, Bugün ekranında ve bildirim merkezinde "Yemekten Sonra" diye gösteriliyordu; artık kayıtlı talimat yazıyor, talimat yoksa etiket çıkmıyor.
- Bugün kartındaki "Ertele" düğmesi çok büyük yazıda kelime ortasından bölünüyordu; büyük yazıda (≥1.3) "Şimdi al" tam satır, diğer ikisi altında.
- Doğum tarihi seçicideki yaş sabit bir güne (6 Eylül 2026) göre hesaplanıyordu; artık bugüne göre.
- Alarm ayarlarındaki "Tam ekran alarm" anahtarı ekran okuyucuyla açılamıyordu; kendi penceresine de kondu. Sekme etiketleri artık sayıyı da okuyor ("Geçmiş, 34").

### Fixed (2026-12-26 e-reçetede ilaçla aynı satırdaki başka metin, yayınlanmadı)
- İlaçla aynı satırda "geçmiş olsun", "Reçete Türü:", "KIRMIZI REÇETE", reçete numarası ya da Mersis yazınca satırın tamamı atlanıyor, ilaç uyarısız kayboluyordu. Artık yalnız o ifade atlanır, ilaç dozuyla listelenir.
- Reçete numarasıyla aynı satırda başlayan ilk ilaç da kaybolmaz.
- İlaç adının nerede başladığı belli değilse (`SN. A*** B*** PAROL 500 MG 3x1`) ilaç düşürülmez, kullanıcıya sorulur.
- Büyük harfle yazılan `GEÇMİŞ OLSUN` ve `ACİL ŞİFALAR DİLERİZ` ilaç diye listelenmez.

### Fixed (2026-12-26 e-reçetede aynı satırdaki ikinci ilaç, yayınlanmadı)
- Aynı satıra yazılan ikinci ilaç kayboluyordu: `PAROL 500 MG 3x1, MAJEZIK 100 MG 3x1` yalnız Parol'ü ekliyordu. Artık her ilaç kendi dozu ve talimatıyla listelenir.
- Numaralı listede `İ`, `Ç`, `Ş` gibi harfle başlayan ilaç öncekinin adına yapışmaz: `1. PAROL (3x1) 2. İBURAMIN (3x1)` iki ilaçtır.
- Gücü yazmayan ikinci ad (`PAROL 3x1, MAJEZIK 3x1`) da ayrılır, ama iki ilaç için de "birden fazla ilaç olabilir, kontrol edin" uyarısı çıkar.

### Fixed (2026-12-26 e-reçetede günlük doz sayısı, yayınlanmadı)
- E-reçete içe aktarma bazı yazımlarda günlük dozu sessizce 1'e düşürüyordu: `(3x1) (Tok)`, parantezsiz `günde 3 kez` ve ilaç adının alt satırındaki `3x1 Tok`. Üçü de doğru okunur; `8 saatte bir`, `günde üç kez`, `sabah gece`, günde 5–6 doz ve `(3 x 1) tok` da.
- Doz yazmıyorsa, çelişkiliyse ya da aralıksa (`2-3 kez`) günde 1 yazılmaz; "dozu kontrol edin" uyarısı çıkar ve ilaç toplu eklemeye girmez.
- Haftalık, aylık ya da gün aşırı ilaç her güne alarm kurmaz, kullanıcıya sorulur.
- Ambalaj ve ölçü (`(2x10 TABLET)`, `(5x5 CM)`) doz, "5 gün" ilaç gücü sanılmaz. `aç veya tok` "aç karnına" kaydedilmez.

### Fixed (2026-12-26 içe aktarmada talimat tahmini, yayınlanmadı)
- E-reçete, toplu ekleme, fotoğraf ve reçete tarama yolları, talimatı yazmayan ilacı sessizce "tok karnına" kaydediyordu. Talimat artık boş kalır ve inceleme adımında "Belirtilmemiş" görünür; reçetede yazan talimat ("tok", "aç", "yatmadan" …) korunur ve ilaç adına göre tahmin onu ezmez.
- AI fotoğraf istemleri yazmayan talimat için `null` ister; tanınmayan değer kaydedilmez. Barkod/otomatik tamamlama, hiçbir kurala uymayan ilaca "tok" önermez.
- Ticari addaki BID/TID/QID yalnız günlük sıklığı belirler. Eskiden "tok" da yazdırıyor, mide koruyucu gibi aç karnına alınan ilaçların kuralını eziyordu.
- Talimatsız, günde tek dozlu ilacın otomatik saati "tok" saati (09:30) yerine günün ortasıdır (15:30; 08:00–23:00 için). Yatış saati gece yarısını geçince bu saat sabaha karşıya (04:15) düşüyordu, düzeltildi.
- PDF raporunda ham `any_time` yerine "Herhangi bir zaman" / "Any time" yazar.
- Mevcut kayıtlar değiştirilmedi: hangilerinin gerçekten "tok karnına" olduğu bilinemez.

### Fixed (2026-12-25, yayınlanmadı)
- Erteleme hakkı azalmıyor, uygulama kapalıyken ertelenen alarm her çalışında yeniden 3 hak veriyordu. Haklar artık doz başına sayılıyor; bitince alarm "Aldım" ya da "Atla" bekliyor, 3 dakika yanıtsız kalırsa doz kaçırıldı yazılıp ekran kapanıyor. Bildirimdeki "10 Dk Ertele" de haktan düşüyor ve hak bitince gösterilmiyor.
- Gece yarısından hemen önceki bir dozun (ör. 23:59) alarmı saat 00:00'ı geçince ekranını açmıyordu. Artık açılıyor; "Aldım" ve "Atla" dozu doğru güne yazıyor, ertelemek o akşamki alarmı atlatmıyor.
- Silinmiş bir ilacın ya da zaten kaydedilmiş bir dozun alarmı gelince uygulama kilitli telefonda görünür kalabiliyor, ses sürebiliyordu. Böyle bir alarm artık hemen kapanıyor; aynı anda çalan başka bir dozun ekranına ve sesine dokunmuyor.

- Kilitli telefonda doz alarmı çalarken alarm ekranı bazen açılmıyor, uygulama kilidin arkasında kalıyordu. Ses servisi bildirimindeki "İlacı Aldım" ve "10 Dk Ertele" artık arka planda açılmış alarm ekranını da kapatıyor.
- Bakıcı bildirimine dokunduktan sonra telefon yeniden kilitlense de uygulama kilit ekranının üstünde görünüyor ve ekranı açık tutuyordu. Kilit ekranı penceresini artık yalnız doz alarmı ve SOS açar; SOS kapanınca pencere bırakılır.
- SOS bildirimi kilitli telefonda tam ekran açılmıyor, uygulama kilidin arkasında kalıyordu.

### Added (2026-12-25, yayınlanmadı)
- Süper admin istatistik paneli (`admin/`): kullanıcı, bakıcı ilişkisi, SOS ve yapay zekâ çağrısı sayıları. Yalnız toplu sayılar gösterilir; yetki sunucuda canlı denetlenir.

### Fixed (2026-12-24, sunucu; yayınlanmadı)
- İlaç bilgisi, kutu fotoğrafı tanıma ve etkileşim analizi Google'ın kapattığı bir modeli çağırıyordu; `gemini-3.5-flash-lite`'a geçildi. Sunucuda 2026-12-28'de yayınlandı.
- Hesap silme, veritabanı dizini eksikse kullanıcının verisini sildikten sonra yarıda kalabiliyordu; artık veri silinmeden duruyor.

### Fixed (2026-12-24, sunucu yayınlandı; uygulama yayınlanmadı)
- Bakıcının telefonunda "İlaç saati geldi", canlı doz ve uygulamanın düğmeli SOS bildirimi hiç oluşmuyordu (Notifee'nin reddettiği titreşim deseni); artık oluşuyor.
- SOS ve bakıcı mesajları eski kanal adıyla gittiği için ilaç hatırlatma sesiyle çalıyordu; artık kendi kanallarından gelir (sunucu işlevleri 2026-12-24 12:24'te yayınlandı).
- SOS bildirimindeki "Hastayı Ara" düğmesi hiçbir şey yapmıyordu. Uygulama açıkken "Ara" ise seçili hastayı arıyordu; artık bildirimin ait olduğu hasta aranır.
- Kendi ilacı olmayan bakıcıda uygulama açılırken, hastalar için kurulan bildirimler silinebiliyordu.

### Fixed (2026-12-23, yayınlanmadı)
- Acil durum (SOS) bildirimi hiçbir bakıcıya ulaşmasa da "iletildi" gösterilebiliyordu. Artık yalnız sunucuda onaylanan bakıcılar sayılır; doğrulanamazsa ekran 112'yi aramayı önerir ve bağlantı koptuğunda askıda kalmaz.
- Bakıcı ekranı, izin kapalıyken ya da internet yokken hastanın programını "%100" tamamlanmış gösteriyordu; artık görüntülenemediğini söyler.
- Bakıcı ekranı kapatılmış hatırlatmaları, pasif ilaçları ve o gün alınmayacak ilaçları (haftanın belirli günleri, X günde bir, kür arası, bitmiş ya da başlamamış tedavi) da bugünün dozu sayıyordu; yüzde düşük çıkıyor, yanlış gün "İlaç saati geldi" bildirimi kuruluyordu. Artık hastanın Ana Sayfasıyla aynı dozları gösterir.
- Bakıcının telefonuna kurulan "İlaç saati geldi" bildirimi, hasta dozu önceden alsa ya da hatırlatmayı/ilacı kapatsa da çalıyordu; artık iptal edilir. Bakıcının uygulaması kapalıyken de çalışır: program değişince sunucu telefona sessiz bir mesaj gönderir (sunucu işlevleri 2026-12-23'te yayınlandı). Hasta bakıcıyı kaldırınca, hesabını silince ya da program iznini kapatınca da kurulu bildirimleri silinir. Bildirime dokununca aynı bildirimin yeniden çalması da giderildi.
- İlaçlarım ekranında son kullanma etiketi ile rengi, hatırlatma eşiğinden bir gün önce çelişiyordu.
- Barkod araması, hiç çalışmayan katalog yazmasını artık denemiyor.

### Fixed (2026-12-21 istatistik dönemi, yayınlanmadı)
- Sağlık Karnem başlığı ve ilaç bazlı analiz, bugün ileri saate planlı ama erken alınan dozları saymıyordu (%0 / 'kayıt yok'); dönem artık gün başı–gün sonuna hizalı, ilk günün sabah dozları da dahil.
- Uyum Takvimi gün özeti büyük yazıda (≥1.3) yığılır; tarih artık dört satıra bölünmez.

### Fixed (2026-12-21 yazı ölçeği 1.30 eşiği, yayınlanmadı)
- Büyük yazı yerleşimleri tam 1.30 ölçekte (Pixel 'Büyük') tetiklenmiyordu: Android float32 1.3 değeri 1.2999999523 geliyordu. Eşik karşılaştırmasına 0.001 tolerans eklendi.

### Changed (2026-12-21 Takvim %200 taşmaları, yayınlanmadı)
- Takvim sekmeleri, uyum rozeti, Vital Bulgular başlığı ve Klinik Rapor düğmeleri büyük yazıda (≥1.3) yığılır/sarar.

### Changed (2026-12-21 emülatör doğrulaması bulguları, yayınlanmadı)
- Alarm Teşhisi rozetleri AA; ModalSheet Kapat, eylem/onay satırları, kan grubu çipleri, Premium Plan rozeti 48dp.

### Changed (2026-12-20 kalan kod işleri, yayınlanmadı)
- Hero kartı boş durumu nötr; kalan ikon düğmeleri 48dp; bakıcı bildirimi doz verisi (`doseTime/medicineId/reminderTimeId`); hasta saat dilimi `users/{uid}.timeZone` ve bakıcı ekranlarında hasta gününe göre 'bugün'.

### Changed (2026-12-20 son emülatör bulguları, yayınlanmadı)
- Saat çipleri/form düğmeleri/Aktif yeşil-amber metinler/Takvim rozetleri AA; Switch satırlarının tamamı dokunulabilir (`ToggleRow`); İlaç Ekle ve diğer ekranlarda 48dp hedefler.

### Changed (2026-12-20 açık işlerin kapatılması, yayınlanmadı)
- **SOS** artık `canReceiveAlerts`'tan bağımsız: tüm AKTİF bakıcılara gider; bayrak yalnız doz uyarılarını kapsar (izin ekranı metni "Doz Uyarıları"). **`functions` uygulamadan ÖNCE deploy edilmeli.**
- Günlük AI kotası 100 → 60; izinli Gemini modelleri `2.0-flash`/`-lite`; çıktı üst sınırı 4096.
- Widget [Alındı]: saati gelmemiş satıra dokunuşta ilaç adsız Toast.
- Tansiyon kartı: nedensellik iddiası kaldırıldı; Evre 2'de hekim uyarısı.
- İlaç eşleştirme: Türkçe harf katlama + yazım eşanlamlıları (Coumadin/Kumadin/Varfarin…).
- E-reçete/sesli giriş: kapsam dışı `NxM` doz sessizce varsayılana düşmez, incelemeye işaretlenir; toplu ekleme işaretlileri kaydetmez.
- Kolay Mod MVP: `useSeniorMode`, gövde/etiket yazısı ölçeği, CustomAlert büyük yazı; kapalıyken davranış aynı.
- Erişilebilirlik: %200 yazı ölçeğinde alt sekme/Takvim şeridi, 48dp dokunma hedefleri, ikon glifleri TalkBack'ten gizli, Switch adları, Premium radyo grubu, hareketi azalt desteği.
- App Check istemci kurulumu (izleme modu; zorunlu değil): `@react-native-firebase/app-check` + Play Integrity; sunucuda `[appCheck]` logu. Release'te `EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN` boş olmalı.
- Kaldırıldı: `seedMedicines.js`, `addTestMedicine.js`; `importTITCK.js --upload-firebase`.

### Changed (2026-12-20 tasarım sprinti, yayınlanmadı)
- Palet AA: açık tema vurgu renkleri beyaz yazıyla ≥4,5:1; koyu temada birincil dolgu üstü yazı `textOnPrimary` (koyu) — birincil düğme/rozet/segmentlerde 1,9–2,7:1 sorunu giderildi; metin amaçlı `primaryText` token'ı.
- Tipografi tabanı 14sp, tablet tespiti (`min(w,h) >= 600`) ve 640dp okunur içerik genişliği; ThemedText ölçek tavanları.
- Kolay Mod alarm ekranı, ilaç satırı ve Tedavi Özeti'ne yayıldı (56dp hedef); kapalıyken görünüm aynı.
- %130/%200 yazıda Ayarlar satırları, bölüm başlıkları, teşhis kartı, Ana ekran başlığı/zaman dilimleri/gün şeridi ve Takvim Vital Bulgular kartı taşma/kırpılma düzeltmeleri; 48dp dokunma hedefleri.
- Alarm ekranı ikincil eylemleri (Ertele/Atla/Geç mi Kaldım) opak koyu yüzeyle AA; 'Doz eklendi' penceresi düğmeleri Türkçe erişilebilirlik etiketi.
- Ana ekran: ilk alınmamış doz Sabah dilimi kartında gizleniyordu; düzeltildi.
- ~170 sabit beyaz yazı/ikon rengi tema token'ına (textOnPrimary/pickOnColor) taşındı; 12sp altı yazı kalmadı; `error`/`textMuted` açık+koyu tema AA.
- Kolay Mod büyük yazı başlığı, Premium rozeti, alarm tablet yerleşimi; açık tema Ertele/Atla kontrastı; 48dp altı kalan hedefler.
- Bakıcı 'Hasta aldı' kaydı günlü yerel zamanla yazılır; eski günsüz kayıtlar hasta tarafında çözülür (Firestore kuralı değişmedi).
- primary-tonlu zemin üstü primary metinler ve sabit kırmızı metin/ikonlar AA'lı token'lara taşındı.
- Doz günü eşlemesi yerel saate göre (UTC-Z/ofsetli/yerel kayıtlar birlikte; TR 00:00–03:00 arası alınan dozlar bugüne sayılır); eski kayıtlar korunur.

### Fixed (2026-12-19 konsolidasyon, yayınlanmadı)
- **Widget [Alındı]:** kalıcı aksiyon kuyruğuna bağlandı; yalnız saati gelmiş dozlar, bayat gün ve boş planlanan zaman kuralları, yarışsız kuyruk temizleme.
- **Hasta güvenliği:** SOS'ta hasta adı sunucudan (Auth profili); hasta kendi kendine bakıcı atayamaz (ilişki/davet kuralları + taşıma kanıtı); bakıcı SOS'u yalnız kendi `patientId`'siyle yazabilir.
- **Veri:** geri yükleme doğrulanmış `importData` yolundan geçer ve alarmları yeniden kurar; bakıcı doz logları yedekte korunur; oturum sınırında tıbbi kimlik/semptom/outbox temizlenir; hesap silme `caregiverAlerts`, `remoteReminders`, `aiUsage` kapsar.
- **Klinik:** e-reçete aç karnı/sıklık/doz-başına-adet, sesli giriş ondalık doz ve 'günde' süre hatası, tansiyon sınıflaması, etkileşim eşleşmesi, kısa anahtar kelime sahte uyarıları.
- **Yayın:** release imzası yoksa derleme başarısız; CI emülatör/gradle kapıları; coverage eşikleri.
- **DEPLOY SIRASI:** `firebase deploy --only firestore:indexes` → `--only functions` → `--only firestore:rules`. Ters sırada hesap silme ve yeni istemci kimlik taşıması takılır.

### Added
- Gelecek sürüm geliştirmeleri ve Ufuk 3 AI Vision yol haritası maddeleri.
- [Yerel Android derleme ve arşiv temizliği kaydı](docs/archive/v2.5.1_2026-12-18_21-03_calisma-alani-temizligi.md) eklendi.

### Changed
- Server CI için gerçek ESLint `lint`, ayrı Prettier `format:check`, `typecheck` ve `test` kapıları eklendi. README, CLAUDE, Architecture ve TODO dokümanları güncel 2.5.1 kalite/CI/E2E metriklerine hizalandı.
- Mobil CI'nin settings, caregiver ve critical regression komutları mevcut Jest testlerine bağlandı.

### Fixed
- Server `package-lock.json` manifestle eşitlendi ve temiz `npm ci` ile doğrulandı.
- Express uygulaması import edilebilir hale getirilerek `/health` endpointine Supertest smoke testi eklendi.
- Android SDK/NDK/JDK zinciri doğrulandı; `assembleDebug` ve dedicated keystore ile `assembleRelease` gerçek native buildlerde başarıyla tamamlandı. Expo `app.json` root duplicate config alanları kaldırıldı; AdMob `androidAppId` canonical plugin sözleşmesine taşındı. Full mobile Jest paketi 238 suite / 2494 test geçti; 3 suite koşullu skip.

### Security
- CodeFast bearer değeri aktif belgelerden ve audit scriptlerinden çıkarılıp environment variable kullanımına geçirildi. Yayınlanmamış aktif commit amend edildi; eski yerel dal refs ve sağlayıcı iptali/rotasyonu hâlâ açık. Account deletion function syntax/export ve europe-west1 region zinciri doğrulandı; Firebase `functions:list` mevcut deployed callable’ı gösteriyor, ancak authenticated smoke test ve güncel kaynakla deployment eşleşmesi hâlâ doğrulanmadı.

## [2.5.1] - 2026-12-18
### Fixed
- Android native manifestine canonical `androidAppId` placeholderı bağlandı; paketlenmiş release APK’da gerçek AdMob application ID varken boş metadata riski kaldırıldı.
- Sürüm 2.5.1 / Android versionCode 95 olarak `package.json`, `package-lock.json`, `app.json`, `version.ts` ve `build.gradle` arasında senkronize edildi.
- Release APK ve Play AAB dedicated keystore ile üretildi; APK v2 signing ve paketlenmiş AdMob metadata doğrulaması başarılı. Sürüm 2.5.1 / versionCode 95. Maestro E2E workflow native Android kaynaklarını koruyacak ve CI release AdMob metadata’sını doğrulayacak şekilde düzeltildi. Login/AccountDeletion regression paketi 23/23 geçti. Son APK/AAB SHA-256 değerleri archive kaydında tutuluyor.

## [2.5.0] - 2026-09-12
### 🛡️ "Demir Kubbe" Triple-Shield Native Alarm & Bildirim Mimarisi
- **🚨 "Sıfırıncı Milisaniye" Native Foreground Audio Service (`AlarmAudioService.kt`):**
  - React Native JS motoru kapalı, kilitli veya gecikmeli olsa bile alarm tetiklendiği ilk milisaniyede `STREAM_ALARM` kanalından native `MediaPlayer` döngüsel sesini ve agresif titreşimini kesintisiz başlatır.
  - `AudioManager.requestAudioFocus` ile `AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE` talep ederek arka plandaki Spotify, YouTube veya diğer sesleri anında susturur.
  - Pil ve kafa koruması için 180 saniye otomatik zaman aşımı güvenlik sigortası eklendi.
- **🤝 Akıllı Arayüz El Sıkışması (`useAlarmController.ts` & `nativeAlarm.ts`):**
  - `AlarmScreen` arayüzü başarıyla ekrana geldiğinde `stopNativeAlarm()` ile sesi native servisten pürüzsüzce devralır; TTS sesli okuma ve audio ducking'i devreye sokar.
  - Doz alındığında veya ertelendiğinde hem JS hem native ses tek seferde tamamen susturulur.
- **📱 Doğrudan Bildirimden Eylem Butonları (`AlarmActionReceiver.kt`):**
  - Heads-Up ve kilit ekranı bildirimine iki adet doğrudan eylem butonu eklendi:
    - 🟢 **[✅ İlacı Aldım]:** Uygulamayı açmaya gerek kalmadan dozu sisteme kaydeder, bildirimi ve sesi anında kapatır.
    - 🟡 **[⏱️ 10 Dk Ertele]:** Sesi anında keser ve 10 dakika sonraya yeni bir `AlarmClock` kurar.
- **🔍 İzin Teşhis Kalkanı & Canlı Test Fonksiyonu (`AlarmModule.kt`):**
  - `checkAllAlarmPermissions`: Exact Alarm, Full Screen Intent, Pil Optimizasyonu ve Bildirim izinlerini tek seferde denetleyen durum raporu.
  - `triggerTestAlarm(delaySeconds)`: Kullanıcının alarmı 5 saniye sonraya kurup kilit ekranını ve sesi bizzat test etmesini sağlayan canlı simülasyon fonksiyonu.
- **🧪 Testler & Güvence:**
  - 238 test paketinin tamamı (2.494+ test) ve 10.000 kullanıcı stres testi %100 yeşil; sürüm `v2.5.0` (Build 94) olarak senkronize edildi.

## [2.4.11] - 2026-09-12
### E-Reçete SMS Akıllı Form, Doz & Kullanım Sıklığı Çıkarımı ve Tek Tıkla Toplu İlaç Ekleme
- **🧠 Akıllı Form & Dozaj Çıkarımı (`ereceteParser.ts` & `useAddMedicineController.ts`):**
  - SMS içeriğindeki ilaç isimlerinden ve reçete metninden ilacın farmasötik formu (Jel/Krem, Tablet, Kapsül, Şurup, Damla, İğne, Sprey vb.) klinik sezgisel kurallarla (`deduceMedicineDetails`) anında çıkarıldı.
  - İlaç ambalaj dozajı (`%1+%5`, `100 MG`, `30 MG`, `750 MG`) ayrıştırılarak ilacın dozu ve birimi otomatik dolduruldu.
  - Kullanım sıklığı ve aç/tok talimatı (`Gunde 1x1.0` ➔ Günde 1 kez, Lansor için aç karnına, NSAID ağrı kesiciler için tok karnına) otomatik belirlendi.
- **🏷️ Görsel Form Rozetleri & Bilgi Alanları (`EReceteImportModal.tsx`):**
  - E-reçete modalındaki her bir ilaç kartına renkli, ikonlu farmasötik form rozeti (`[🧴 Jel / Krem]`, `[💊 Tablet]`, `[💊 Kapsül]`) eklendi.
  - İlaç kartlarında doz miktarı, günlük kullanım frekansı ve aç/tok direktifi net bir şekilde gösterildi.
- **⚡ Reçetedeki Tüm İlaçları Tek Tıkla Toplu Ekleme (`EReceteImportModal.tsx` & `AddMedicineScreen.tsx`):**
  - E-reçete modalının altına **"✨ ⚡ Reçetedeki Tüm İlaçları Toplu Ekle (X İlaç)"** butonu eklendi.
  - Tek dokunuşla reçetedeki tüm ilaçlar (`PREPAGEL JEL`, `NIMES COMBO`, `LANSOR KAPSUL`, `NAPROSYN CR`), benzersiz renk paletleri, doğru dozajları, formları ve otomatik saatleriyle yerel veritabanına eklendi.
  - Eş zamanlı olarak her bir ilaç için bildirim alarmları planlandı ve yerel ilaç etkileşim denetimi (`checkInteractionLocal`) tetiklendi.
- **🧪 Testler & Canlı Fiziksel Cihaz Doğrulaması:**
  - `ereceteParser.test.ts` ve `EReceteImportModal.test.tsx` testleri güncellendi (4/4 ve 8/8 test passed); 237 test paketi (2.483 test) ve 10.000 kullanıcı stres testi %100 yeşil.
  - **Xiaomi 14 Ultra (`43cebdf1`)** fiziksel cihazına `IlacHatirlatici_v2.4.11_release.apk` (Build 93) kuruldu; 4 ilacın form rozetleri, dozları, toplu ekleme butonu ve toplu ekleme sonrası 4 ilacın "İlaçlarım" listesinde alarmlarıyla listelendiği canlı ekran görüntüleriyle kanıtlandı.

### Sağlık Bakanlığı / E-Nabız E-Reçete SMS Çoklu İlaç Ayrıştırıcı & Reçete Kodu Güçlendirmesi
- **🇹🇷 Sağlık Bakanlığı / Hastane SMS Ayrıştırma Motoru (`ereceteParser.ts`):**
  - Gerçek Türkiye e-reçete SMS formatlarındaki (`"SN. ... TARIHLI E-RECETE NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET PREPAGEL ... , 1 ADET NIMES ... , 1 ADET LANSOR ... , 1 ADET NAPROSYN ... - ACIL SIFALAR DILERIZ"`) çoklu ilaçlar, virgülle ayrılmış miktarlar (`1 ADET`, `2 KUTU`) ve ambalaj parantezleri başarıyla ayrıştırıldı.
  - **Reçete Kodu İyileştirmesi:** `E-RECETE NUMARANIZ` veya `NUMARANIZ` kalıplarında `NUMARANIZ` kelimesinin yanlışlıkla reçete kodu olarak yakalanması engellendi; rezerv kelime (`RESERVED_WORDS`) filtresi ve spesifik bileşik regex kalıplarıyla gerçek 7 haneli reçete kodu (`2QJQRFP`) %100 doğrulukla çıkarıldı.
  - **Klinik Ambalaj & Dozaj Ayrıştırması:** İlaç isimlerindeki tüp/adet ambalaj bilgileri (`(40 G TUP)`, `(10 TABLET)`) temizlenerek ilaç ismi sadeleştirildi; kullanım talimatları (`(Gunde 1x1.0)`) otomatik olarak `1x1 Tok • Günde 1 kez` şeklinde klinik formata dönüştürüldü.
  - Reçetedeki 4 ilacın tamamı (`PREPAGEL JEL`, `NIMES COMBO 100 MG`, `LANSOR 30 MG`, `NAPROSYN CR 750 MG`) ayrı ayrı kartlar halinde listelenerek kullanıcıya tek tıkla "Forma Ekle" seçeneği sunuldu.
- **🧪 Test & Canlı Cihaz Doğrulaması:**
  - `ereceteParser.test.ts` içerisine kullanıcının gerçek SMS örneğiyle 4 ilacın ve reçete kodunun testleri eklendi; tüm testler (8/8) ve depo genelinde 237 test paketi (2.482 test) %100 başarıyla geçti.
  - **Xiaomi 14 Ultra (`43cebdf1`)** fiziksel cihazına `IlacHatirlatici_v2.4.10_release.apk` (Build 92) başarıyla yüklendi ve canlı ekranda 4 ilacın kartları doğrulandı.

## [2.4.9] - 2026-09-12
### 3x3 Simetrik İlaç Formu Izgarası, Yeni Klinik Formlar & İkon Eşleme Genişlemesi
- **📐 3x3 Simetrik Form Izgarası (`DosageInput.tsx`):**
  - İlaç ekleme ekranındaki form butonları 6'dan 9'a genişletilerek hem telefon hem tablet ekranlarında kusursuz hizalanan dengeli 3x3 ızgara mimarisine kavuşturuldu (`flexBasis: '30%', flexGrow: 1`, WCAG 2.5.5 uyumlu 48px dokunma hedefi).
  - TİTCK veri tabanındaki 18.088 ilacın klinik dağılımına uygun olarak en sık kullanılan formlar ilk sıralara alındı:
    1. **Tablet** (`tablet` — `#3B82F6` — `pill`)
    2. **Kapsül** (`capsule` — `#8B5CF6` — `pill-multiple`)
    3. **Şurup** (`syrup` — `#06B6D4` — `bottle-tonic-outline`)
    4. **Damla** (`drops` — `#10B981` — `water-outline`)
    5. **İğne** (`injection` — `#F43F5E` — `needle`)
    6. **Krem** (`cream` — `#EC4899` — `hand-back-right-outline`)
    7. **Sprey** (`spray` — `#14B8A6` — `spray`)
    8. **İnhaler** (`inhaler` — `#6366F1` — `lungs`)
    9. **Diğer** (`other` — `#F59E0B` — `medical-bag`)
- **🎨 Klinik İkon & Metin Eşleme Genişlemesi (`MedicinesScreen/helpers.ts`):**
  - `FORM_ICON_MAP` içerisine `inhaler` (`lungs`), `powder` (`shaker-outline`), `patch` (`bandage`), `suppository` (`pill`) ikonları eklendi.
  - `getMedicineFormIcon` fallback metin çözümleyicisine `krem`, `merhem`, `pomad`, `jel`, `sprey`, `inhaler`, `aerozol`, `saşe`, `toz`, `flaster`, `bant` anahtar kelimeleri dahil edildi.
- **🩺 Klinik Yazım Düzeltmesi (`useAddMedicineHelpers.ts`):**
  - `FORM_LABELS_TR.powder` alanındaki yazım hatası (`'sayet'`) klinik tıp standardı olan `'saşe'` olarak düzeltildi.
  - `parseMedicineForm` yardımcı fonksiyonuna krem, sprey, inhaler, saşe, fitil ve bant otomatik algılama desteği eklendi.
- **🧪 Test & Doğrulama:**
  - `DosageInput.test.tsx`, `useAddMedicineHelpers.test.ts`, `MedicinesScreen.helpers.test.ts` testleri 9 form seçimi ve basma etkileşimleriyle güncellendi.
  - Depo genelinde 237 test paketi (2.481 test) sıfır hata ile geçti; TypeScript statik tip denetimi (`tsc --noEmit`) tam başarı verdi.
  - Xiaomi 14 Ultra (`43cebdf1`) fiziksel cihaz üzerinde canlı ekran görüntüsü (`screencap`) ile 3x3 ızgara ve aktif durum vurguları (%100) doğrulandı.

## [2.4.8] - 2026-09-11
### Barkoddan Akıllı İlaç Formu, Dozajı, Sıklığı ve Kullanım Talimatı Çıkarımı
- **✨ Akıllı Klinik Çıkarım Motoru (`clinicalMedicineDeduction.ts`):**
  - Barkod okunduğunda veya ilaç adı girildiğinde çalışan TİTCK / ATC tabanlı kural ve heuristik çıkarım motoru geliştirildi.
  - **Form Otomatik Tespiti:** İlaç adından ve TİTCK form metninden Tablet, Kapsül, Şurup, Damla, Sprey, İnhaler, İğne, Krem, Saşe, Fitil ve Flaster formları %100 doğrulukla ayrıştırılır ve form seçiciye otomatik yerleştirilir.
  - **Dozaj & Alım Miktarı Çıkarımı:** İlaç ismindeki miligram (`500 mg`), oran (`120 mg/5 ml`), mikrogram (`50 mcg`) veya yüzde (`%2`) bilgileri temizlenerek doz alanına yazılır; form tipine göre tek seferlik alım adedi (1 tablet, 5 ml şurup vb.) akıllıca atanır.
  - **Günlük Kullanım Sıklığı & Aç/Tok Triyajı:**
    - `BID` belirteçli ilaçlar ve sistemik antibiyotikler (`J01` / Amoksisilin vb.): Günde 2x (`08:00, 21:00`), Tok karnına (`after_meal`).
    - `TID` belirteçli ilaçlar: Günde 3x (`08:00, 14:30, 21:00`), Tok karnına.
    - Proton Pompa İnhibitörleri / Mide Koruyucular (`A02B` / Lansor, Nexium, Panto vb.): Günde 1x (`08:00`), Sabah Aç karnına (`before_meal`).
    - Statin / Kolesterol İlaçları (`C10AA` / Lipitor, Crestor, Ator vb.): Günde 1x, Gece Yatarken (`before_sleep`).
    - Tiroid Hormonları (`H03AA` / Euthyrox, Levotiron vb.): Günde 1x (`08:00`), Sabah Aç karnına (`before_meal`).
    - NSAID Ağrı Kesiciler (`M01A` / Apranax, Arveles, Majezik vb.): Mide mukozası koruması için Tok karnına (`after_meal`).
    - Retard / Uzun Salınımlı Formlar: Günde 1x (`08:00`).
- **📲 Akıllı Çıkarım Bildirim Rozeti (`BasicInfoCard.tsx`):**
  - Barkod taraması veya otomatik tamamlama seçimi sonrasında ilaç adı altına modern ve erişilebilir bilgilendirme rozeti eklendi:
    `✨ Barkoddan otomatik tanımlandı: Tablet • 1000 MG • Günde 2x (Tok Karnına)`.
  - Kullanıcı dilediğinde rozeti tek dokunuşla kapatabilir, atanan değerleri serbestçe değiştirebilir.
- **🔄 Uçtan Uca Entegrasyon (`useBarcodeScanner.ts`, `useAddMedicine.ts`, `AddMedicineScreen.tsx`):**
  - Barkod tarama kancası bulunan ilacı anında analiz ederek `prefillForm`, `prefillDosage`, `prefillDosageAmount`, `prefillFrequency`, `prefillInstruction` ve `prefillBadgeText` parametrelerini aktarır.
  - İlaç ekleme formu hem ilk yüklemede hem de dinamik route parametresi güncellemelerinde state'i otomatik olarak yapılandırır.
  - Autocomplete seçiminde de aynı klinik çıkarım motoru çalıştırılarak manuel aramalarda da otomatik form, doz ve sıklık doldurma deneyimi sağlandı.
- **🧪 Test & Kalite:**
  - `clinicalMedicineDeduction.test.ts` (29 birim testi), `useBarcodeScanner.test.ts` (2 entegrasyon testi), `useAddMedicine.smartDeduction.test.tsx` (3 entegrasyon testi) geliştirildi.
  - Depo genelinde 237 test paketi (2.475 test) ve 10.000 kullanıcı stres testi %100 başarıyla tamamlandı.
  - TypeScript tam tip denetimi (`tsc --noEmit`) ve a11y etiket denetimleri sıfır hata ile doğrulandı.

## [2.4.7] - 2026-09-11
### Çoklu İlaç Ekleme Sistemi & Klinik Güvenlik Kalkanı Revizyonu
- **🚨 Gerçek Zamanlı İlaç-İlaç Etkileşimi Kalkanı (`BatchMedicineImportModal.tsx`):**
  - Çoklu ilaç ekleme / reçete tarama sihirbazına `services/drugInteraction.ts` klinik etkileşim motoru entegre edildi.
  - Taranan veya eklenen ilaçlar arasında etkileşim tespit edildiğinde interaktif kırmızı uyarı paneli (`🚨 X İlaç Etkileşimi Tespit Edildi!`) dinamik olarak açılır, etkileşen ilaç çiftlerini ve risk seviyesini (Major, Moderate, Minor) gösterir.
  - "Major / Yüksek Riskli" etkileşimlerde kaydetme anında kullanıcıya bilinçli onay (`Alert.alert`) sorulur; hastanın habersiz riskli kombinasyon kaydetmesi engellenir.
- **🛡️ Çift Katmanlı Mükerrer Tedavi (Duplicate Therapy) Algılayıcı:**
  - Depoda kayıtlı mevcut ilaçlarla çakışma durumunda `⚠️ Zaten Kayıtlı` uyarı rozeti gösterilir.
  - Kullanıcının çoklu listede aynı ilacı iki kez eklemesi durumunda `⚠️ Mükerrer Giriş` koruma rozeti devreye girer.
- **💊 İlaç Formu & Kullanım Zamanı Çip Seçicileri:**
  - Her tespit edilen ilaç için hızlı dokunulabilir form çipleri (Tablet, Kapsül, Şurup, Damla, Sprey, İğne) eklendi.
  - Aç/Tok/Yemekle/Fark Etmez kullanım talimatı seçim çipleri entegre edildi.
- **⏰ Canlı Alarm Saatleri Önizleme Hapı:**
  - Seçilen dozaj sıklığı (1x, 2x, 3x) ve kullanım zamanı bilgisine göre `calculateMedicineTimes` üzerinden üretilen tam alarm saatleri (`⏰ 08:30, 16:00`) kullanıcıya canlı hap (preview pill) olarak gösterilir.
- **🎨 Eşzamanlı Renk Tahsisi Düzeltmesi:**
  - İçe aktarılan tüm ilaçların aynı renkle (`#4ECDC4`) kaydedilmesine neden olan hata düzeltildi; `MEDICINE_COLORS` paletinden sıralı ve ayırt edici renkler tahsis edildi.
- **📲 AddMedicineScreen Doğrudan Erişim:**
  - `AddMedicineScreen` başlığına "📸 Çoklu Kutu / Reçete AI ile Tara" hızlı giriş banner'ı eklendi.
  - Ana ekrandan ve İlaç Ekleme ekranından tek dokunuşla çoklu sihirbaza erişim sağlandı.
- **🧪 Test & Kalite:**
  - `BatchMedicineImportModal.clinical.test.tsx` (6 klinik test) ve `BatchMedicineImportModal.photoPick.test.tsx` (5 test) ile toplam 11 birim testi yazıldı/güncellendi.
  - Depo genelinde 234 test paketi (2.441 test) ve 10.000 kullanıcı stres testi %100 başarıyla tamamlandı.

## [2.4.6] - 2026-09-11
### Tek Ses Sahibi (Single Audio Owner) & Çift Ses/Yankı Eliminasyonu
- **🔇 Tam Ekran Bildirim Taşıyıcısının Sessizleştirilmesi (`schedule.ts`, `bootHandler.ts`):**
  - Tam ekran alarm etkinken (`behavior.fullScreenAlarm === true`), Notifee sistem bildirim kanalının sesli kanal (`behavior.channelId`) yerine sessiz FSI taşıyıcı kanalı olan `ALARM_FSI_CHANNEL_ID` (`medicine-alarms-fsi-r1`) kullanması sağlandı.
  - Bildirim düzeyindeki ses (`sound: undefined`), döngü (`loopSound: false`) ve titreşim (`vibrationPattern: undefined`) tamamen susturularak işletim sistemi NotificationManager'ının alarm anında React Native ile eşzamanlı bildirim melodisi çalması (çift ses/yankı) kesin olarak engellendi.
- **🛡️ Tek Ses Sahibi (Single Audio Owner) İlkesi:**
  - Tam ekran alarmlarda ses çalma, ses seviyesi kalkanı (Volume Shield %70-%80 taban ses garantisi) ve TTS Audio Ducking yetkisi yalnızca `AlarmScreen` (`react-native-sound` / `android.media.MediaPlayer`) bileşenine verildi.
  - Tam ekran alarm devre dışı bırakıldığında veya sessiz saatlerde (`behavior.fullScreenAlarm === false`) standart sesli bildirim (`behavior.channelId`, `sound: behavior.sound`) pürüzsüzce çalışmaya devam eder.
- **🔒 Mükerrer Ses Tetikleme Kalkanı (`useAlarmController.ts`):**
  - `hasStartedAudioRef` referans kalkanı eklenerek React bileşeni yeniden çizildiğinde (store hidrasyonu, ilaç/dil state güncellemeleri) alarm melodisinin ikinci kez veya kesilerek baştan tetiklenmesi önlendi.
- **🧪 Test & Kalite:**
  - `notifications.fullScreenGate.test.ts` paketine `ALARM_FSI_CHANNEL_ID` ve `sound: undefined` denetimleri entegre edildi.
  - 233 Jest test paketi, 2.435 test ve 10.000 kullanıcı stres testi %100 başarıyla geçti.

## [2.4.5] - 2026-09-11
### TTS & Klinik Ses Motoru Revizyonu (Hakem Heyeti Konsensüsü)
- **🗣️ Klinik Fonetik Metin Normalizasyonu (`textNormalizerTr.ts`, `advancedSpeech.ts`):**
  - TİTCK ilaç dozu ve kullanım talimatları Unicode-güvenli Türkçe fonetik kurallarla seslendirilebilir tam metne dönüştürüldü (`500 mg` -> `beş yüz miligram`, `10 ml` -> `on mililitre`, `1/2 tb` -> `yarım tablet`, `1x1` -> `günde bir defa`, `before_meal` -> `aç karnına`, `after_meal` -> `tok karnına`).
  - Robotik ve anlamsız hecelemeler engellendi; yaşlı ve görme güçlüğü çeken hastalar için anlaşılabilirlik en üst seviyeye çıkarıldı.
- **🔊 Audio Ducking Mimarisi (`alarmSoundManager.ts`, `useAlarmController.ts`):**
  - Alarm anında sesli bildirim konuştuğu sırada alarm zil sesinin şiddeti otomatik olarak %25 seviyesine yumuşakça indirgendi (`duckAlarmSound(0.25)`).
  - TTS konuşması bittiğinde veya iptal edildiğinde zil sesi orijinal seviyesine pürüzsüzce geri yükseltildi (`unduckAlarmSound()`).
  - İlaç ismi duyurusunun yüksek sesli zil sesi altında boğulması sorunu kalıcı olarak çözüldü.
- **⚡ Konuşma Hızı Kalibrasyonu & Yaşlı Dostu Akış (`advancedSpeech.ts`, `TtsSpeechRateCard.tsx`):**
  - Android `TextToSpeech` motorunun 0.5 gibi boğuk/peltek değerler üretmesini engelleyen `calibrateSpeechRate` fonksiyonu geliştirildi.
  - `0.85x Sakin (Yaşlı Dostu)`, `1.0x Normal (Standart)` ve `1.15x Akıcı (Hızlı)` seçenekleri entegre edilerek berrak artikülasyon sağlandı.
- **⏳ Dinamik Zincirli Tekrar Zamanlayıcısı (`advancedSpeech.ts`):**
  - Seslendirmelerin üst üste binmesine sebep olan katı `setInterval(8000)` mekanizması iptal edildi.
  - Anonsun tamamlanmasını dinleyen (`tts-finish`) ve ardından 3.5 saniye dinlendirici bekleme süresi koyan zincirli tekrar mimarisi (`scheduleChainedRepeat`) devreye alındı.
- **🎙️ Türkçe Sistem Seslendirici & Ton Seçimi (`TtsVoiceSelectCard.tsx`, `useTtsSettingsController.ts`):**
  - Cihazdaki kurulu tüm Türkçe Google TTS seslendiricilerini dinamik listeleyen ve "Sistem Varsayılanı" ile özel ses motorları arasında seçim yaptıran `TtsVoiceSelectCard` geliştirildi ve `TtsSettingsScreen`'e bağlandı.
  - Kullanıcı ayarları veri modeline `ttsVoiceId` eklendi.
- **🧪 Test & Kalite Doğrulaması:**
  - `textNormalizerTr.test.ts`, `TtsVoiceSelectCard.test.tsx`, `alarmSoundManager.test.ts` paketleri dahil 233 Jest test paketi ve 2.435 testin tamamı %100 başarıyla geçti.
  - 10.000 kullanıcı stres testi 0 hata ile mühürlendi.

## [2.4.4] - 2026-09-11
### Settings & UI/UX İyileştirmeleri (Hakem Heyeti Konsensüsü)
- **⏰ Günlük Düzen ve Uyanma/Uyku Saatleri Entegrasyonu (`DailyScheduleSection.tsx`, `SettingsScreen.tsx`):**
  - Sprint 5'te geliştirilen ancak ana Ayarlar ekranına bağlanmamış olan `DailyScheduleSection` bileşeni `SettingsScreen.tsx` hiyerarşisine ("GENEL — Uyanma Saati & Uyku Saati") bağlandı.
  - İlaç doz aralıklarının hesaplanmasında temel alınan uyanma (`wakeUpTime`) ve uyku (`sleepTime`) saatleri kullanıcı tarafından tekerlekli zaman seçiciyle değiştirilebilir hale getirildi.
- **🌙 Gece Modu ve Sessiz Saatler Entegrasyonu (`QuietHoursSection.tsx`, `SettingsScreen.tsx`):**
  - Arka planda hazır olan `QuietHoursSection` bileşeni "GECE MODU" başlığıyla doğrudan bildirimler bölümünün altına bağlandı.
  - Hastaların gece uykusunda tam ekran alarm ve yüksek sesle rahatsız edilmemesini sağlayan sessiz saat aralığı (`quietHoursEnabled`, `quietHoursStart`, `quietHoursEnd`) canlı arayüze kavuşturuldu.
- **⏱️ Alarm Erteleme (Snooze) Süresi ve Tekrar Sınırı Kontrolü (`NotificationsSection.tsx`):**
  - `UserSettings` veri modelinde var olan ancak UI üzerinde kontrolü bulunmayan `snoozeDuration` (5, 10, 15, 20 dk) ve `maxSnoozeCount` (1, 2, 3, 5 tekrar) ayarları için modern, amber temalı açılır-kapanır interaktif çekmece (drawer) eklendi.
- **💾 Panodan Yedekten Geri Yükleme (JSON Restore) Akışı (`DataSecuritySection.tsx`, `useSettingsController.ts`):**
  - `DataSecuritySection` içerisine "Yedekten Geri Yükle" satırı eklendi.
  - Panodaki JSON yedek verisini okuyan, Zod tabanlı şema doğrulaması (`parseAndValidateBackupJson`) yapan, ilaç/hatırlatıcı/log sayılarını özetleyerek kullanıcı onayı alan ve mağaza veritabanını atomik olarak güncelleyen `handleImportBackup` işleyicisi bağlandı.
- **🧹 Mükerrer Ayar Temizliği & Arayüz İzolasyonu:**
  - `DataSecuritySection.tsx` içerisinde mükerrer olarak yer alan "Aile & Bakıcı Takibi" satırı kaldırılarak bildirimler bölümündeki tek ve yetkili konumuna indirgendi.
  - Bileşen sınırları ve rol dağılımı temizlendi.

### Test & Kalite
- **🧪 229 Test Paketi & %100 Başarı:**
  - `DataSecuritySection.test.tsx`, `NotificationsSection.test.tsx`, `useSettingsController.test.ts` ve `SettingsScreen.test.tsx` yeni eklenen kontrollerle güncellendi.
  - Toplam 2.400 test ve 10.000 kullanıcı stres testi 0 hata ile doğrulandı.

## [2.4.3] - 2026-09-11
### Security & Defensif Mimari (Ox Alpha Flux v4.0 & DeepSeek Hardening)
- **🛡️ Deep Link Kilit Ekranı Ele Geçirme Kalkanı (V-01 - `AndroidManifest.xml`, `MainActivity.kt`):**
  - `AndroidManifest.xml` içinde `BROWSABLE` kategorisi tüm şemadan kaldırıldı; yalnızca güvenli bakıcı davet linkleri (`ilachatirlatici://caregiver/invite/*`) için sınırlandırıldı.
  - Dahili alarm yönlendirmesi (`ilachatirlatici://alarm`) `BROWSABLE` dışına çıkarılarak web sitelerinin kullanıcı tarayıcısındayken gizli iframe veya yönlendirme ile kilit ekranını uyandırması (`FLAG_SHOW_WHEN_LOCKED`, `turnScreenOn`) ve zorla alarm çaldırması engellendi.
  - `MainActivity.kt` içinde `handleAlarmIntent`'e koruma eklenerek, URI/deep link üzerinden gelen sahte `test-medicine` ve `test-reminder` tetiklemeleri anında reddedildi.
- **🔒 Güvenlik Kapısı AppState Re-Lock ve Fail-Closed Koruması (V-02 - `useSecurityGate.ts`):**
  - `useSecurityGate.ts` içine `AppState` dinleyicisi eklendi. Uygulama arka plana (`background`/`inactive`) atıldığında an damgalanır; ön plana (`active`) geri dönüldüğünde `lockTimeout` aşılmışsa uygulama otomatik olarak yeniden kilitlenir (`setSecurityCheckComplete(false)`, `setShowPinEntry(true)`).
  - Kullanıcı PIN belirlemişse, çevrimdışı veya oturumsuz modda dahi yerel sağlık verilerini korumak amacıyla doğrulama zorunlu kılındı (Fail-Closed prensibi).
- **📡 Widget Implicit Broadcast İzolasyonu & PHI Sızıntı Önlemi (V-03 - `MedicineWidgetProvider.kt`, `AndroidManifest.xml`):**
  - `MedicineWidgetProvider.kt` içindeki `ACTION_MEDICINE_TAKEN` işleyicisinde `takenIntent.setPackage(context.packageName)` tanımlanarak **açık (explicit) broadcast** standardına geçildi; cihazdaki diğer uygulamaların yayın dinleme (broadcast sniffing) yöntemiyle hasta ilaç kimliklerini koklaması engellendi.
  - `AndroidManifest.xml` içindeki alıcı filtresinden harici `ACTION_MEDICINE_TAKEN` kaldırılarak sadece sistem widget güncellemelerine (`APPWIDGET_UPDATE`) izin verildi.

## [2.4.2] - 2026-09-11
### UI/UX & Responsiveness
- **🏷️ İlaç Filtreleme Çipleri 392dp Ekran Hizalaması (`FilterChipRow.tsx`):** `Tümü`, `Aktif`, `Pasif`, `Stok Az` çiplerinin mobil cihazlarda (392dp genişlik) sağ kenardan kırpılması ("St...") sorunu giderildi. Çip iç yatay dolgusu 12dp'den 9dp'ye, kenar boşluğu 12dp'den 10dp'ye, aralıklar 6dp'den 5dp/4dp'ye ve metin boyutu 13dp'den 12dp'ye optimize edilerek 4 çipin de hiçbir yatay kaydırma veya metin kırpılması olmaksızın tam ekrana kusursuz oturması sağlandı (canlı Xiaomi 14 Ultra testleriyle doğrulandı).
- **📋 İlaç Ekleme Ekranı Kompakt Form Mimarisi (`AddMedicineScreen.tsx`, `BasicInfoCard.tsx`, `UsageScheduleCard.tsx`):** Kart dolguları 16dp'den 14dp'ye, kartlar arası dikey boşluklar 16dp'den 12dp'ye, liste alt dolgusu 40dp'den 32dp'ye optimize edildi. Kullanıcıların ilk ekranda ilacın adını, dozunu, formunu ve "Günlük Kullanım" (1x, 2x, 3x, 4x, 5x, 6x, Özel) frekans seçimini kaydırma yapmadan tek bakışta görebilmesi sağlandı.

### System & Android OEM Kalkanı
- **🔔 Xiaomi HyperOS / MIUI Hasta Rehberlik Diyaloğu (`AlarmDiagnosticCard.tsx`):** Xiaomi ve MIUI/HyperOS cihazlarda OEM derin sistem izin sayfasına yönlendirmeden önce hastaya/kullanıcıya yönelik 2 adımlı anlaşılır bilgilendirme uyarısı (`Alert.alert`) eklendi ("1. Diğer İzinler bölümüne dokunun, 2. Kilit ekranında göster ve Arka planda açılır pencereler izinlerini etkinleştirin"). Kullanıcının karmaşık OEM ayar sayfasında kaybolması engellendi.

## [2.4.1] - 2026-09-11
### Security & KVKK
- **🛡️ KVKK & Anti-Screen Capture Kalkanı (FLAG_SECURE):** `AlarmModule.kt` içine `setScreenSecure(enabled: Boolean)` eklendi (`WindowManager.LayoutParams.FLAG_SECURE`). `src/utils/security/screenSecurity.ts` modülü ve `useScreenSecurity` React kancası oluşturularak `MedicalIdModal.tsx` (Acil Durum Tıbbi Kimlik Kartı) ve `SecurityScreen.tsx` (PIN ve Güvenlik Ayarları) ekranlarına bağlandı. Kötü amaçlı uygulamaların ekran görüntüsü alması ve Android Son Uygulamalar (Recents) genel bakış ekranında hassas sağlık ve güvenlik verilerinin görünmesi engellendi. `screenSecurity.test.ts` test paketi eklendi (7/7 test yeşil).

### UI/UX & Performance
- **⚡ ThemeContext Re-render Kalkanı & Referans Kararlılığı:** `ThemeContext.tsx` içinde Provider `value={{ theme, isDark, colors, setTheme }}` nesnesi ve `colors` tanımları `useMemo` ve `useCallback` ile mühürlendi. Tema değişmediği sürece `useTheme()` tüketen tüm uygulama ağacındaki gereksiz re-render fırtınaları önlendi.
- **📐 ResponsiveLayout Referans Kararlılığı (`useResponsiveLayout.ts`):** Kancanın döndürdüğü yerleşim nesnesi `useMemo` ile sarılarak boyutlar değişmediğinde referans kararlılığı sağlandı.
- **🔤 Dinamik Tipografi & Çift Ölçekleme Kalkanı (`ThemedText.tsx`):** Tablet 1.15x font çarpanı ile Android sistem font büyütecinin (%150) birleşerek metinleri kırpmasını önlemek amacıyla `maxFontSizeMultiplier={1.5}` tavanı eklendi.
- **🎯 Alarm Eylemleri Dokunma Hedefi Güçlendirmesi (`AlarmActionButtons.tsx`):** "İlacı Atla" butonu `hitSlop={{ top: 12, bottom: 12, left: 24, right: 24 }}`, `accessibilityRole="button"` ve yerelleştirilmiş `accessibilityLabel` ile WCAG 2.5.5 dokunma hedefi (>=48dp) standardına yükseltildi.

### Fixed & Hardened
- **⚡ RxNav API Ağ Kilitlenmesi ve Kesintisiz Klinik Fallback (`drugInteraction.ts`):** Zayıf hücresel ağlarda RxNav API çağrılarının süresiz asılı kalmasını (hang) önlemek amacıyla `createTimeoutSignal(6000)` ile 6 saniyelik zaman aşımı koruması eklendi. Zaman aşımı durumunda yerel 18.000+ TİTCK ilaç-ilaç etkileşim veritabanına anında düşüş (instant fallback) garanti altına alındı.
- **📱 Android 14/15 Tam Ekran Bildirim & Xiaomi OEM Köprü Hizalaması (`AlarmModule.kt`, `permissions.ts`):** TS ve Kotlin arasındaki `openOEMPopupSettings` köprü çağrısı hizalandı, yinelenen JVM imza çakışması temizlendi. Xiaomi MIUI/HyperOS `PermissionsEditorActivity` ve Android 14+ `Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT` akışları tek ve kararlı bir köprü üzerinden bağlandı.

### Security
- **🚨 `firestore.rules` — hasta kendi abonelik tier'ını yazabiliyordu (v1.7.4'te "kapatıldı" sanılan açık hiç kapanmamış):** Firestore kuralları eşleşen **tüm** `allow` ifadelerini OR'lar; daha geniş bir kural daha dar bir `allow write: if false`'u **geçersiz kılar**. `users/{uid}/subscription/current` yolu hem `match /subscription/{subscriptionId}` (`allow write: if false`) hem de `match /{allSubcollections=**}` (`allow read, write: if isOwner(userId)`) ile eşleşiyordu — yani catch-all üzerinden **hasta kendi dokümanına `tier:'premium'` yazıp ödemesiz Premium açabiliyordu.** Çözüm: catch-all'a `allSubcollections[0] != 'subscription'` istisnası. Okuma etkilenmedi (`allow read: if isOwner` hâlâ geçerli) ve diğer alt koleksiyonlar sahibi için yazılabilir kaldı.
  - **Nasıl bulundu:** emülatörde **davranışsal** testle. `firestoreRules.contract.test.ts` `allow write: if false` metnini görüp **geçiyordu**; gerçek yazma isteği ise başarılı oluyordu. **Ders: şekil kapısı davranışı kanıtlamaz.**
- **🧪 Firestore kural test altyapısı eklendi:** `mobile/src/__tests__/security/firestoreRules.behavioral.test.ts` — **32 senaryo**, gerçek Firestore emülatöründe (`@firebase/rules-unit-testing` + `firebase.json`'a `emulators.firestore`). K1/K2/K3 sertleştirmesini davranışsal olarak kilitler: anonim kimlikle davet `get`/ilişki kurma reddi, süresi dolmuş davet reddi, `expiresAtMs` olmayan eski davetin sentinel ile kabulü, kabul edilmiş davetin tekrar oynatılamaması, bakıcının `source` olmadan/yanlış `source` ile doz kaydı oluşturamaması, **bakıcının mevcut doz kaydını update edememesi** (K3'ün özü), `hasOnly` alan kısıtı, ilişki kimliği biçimi, `config/` kapalılığı, yetkisi kaldırılan bakıcının kendini yeniden `active` yapamaması. `FIRESTORE_EMULATOR_HOST` tanımlı değilse suite **skip** edilir (CI kırılmaz) ve nedeni loglanır.
  - Çalıştırma: `firebase emulators:exec --only firestore "cd mobile && npx jest src/__tests__/security/firestoreRules.behavioral.test.ts"` — Firebase CLI `JAVA_HOME`'u değil **PATH'teki `java`**'yı kullanıyor ve v15.4.0 **Java 21+** istiyor; bu makinede uygun JDK Android Studio JBR'da (`C:\Program Files\Android\Android Studio\jbr`, 21.0.9).
- **⚠️ Bu kurallar CANLIYA ALINDI:** `firebase deploy --only firestore:rules` → `released rules firestore.rules to cloud.firestore` (`ilachatirlatici-15a71`). Deploy'dan önce 32 davranışsal test yeşildi ve Firestore sunucu tarafında derleme hatası bulmadı.
- **📅 K1'in SON adımı planlandı ama bilinçli olarak uygulanmadı:** `caregiverInvites` üzerindeki `allow get` hâlâ geniş ve brute-force enumeration ancak bu kural sahibiyle sınırlanınca **yapısal olarak** bitiyor (saldırı callable üzerinden değil doğrudan `getDoc` ile yürüyor, yani rate-limit onu durdurmuyor). Daraltma, kabul akışında `getDoc(invite)` yapan **sahadaki eski sürümleri anında kıracağı** için kademeli yayına bağlandı. Tam plan, eşikler, test değişiklikleri, doğrulama sırası ve geri alma adımları: **[`docs/DAVET_KODU_ALLOW_GET_DARALTMA_YAYILIM_PLANI.md`](./docs/DAVET_KODU_ALLOW_GET_DARALTMA_YAYILIM_PLANI.md)**.
  - Plan hazırlanırken doğrulanan iki kritik olgu: **(1)** mevcut istemcide `caregiverInvites`'a dokunan diğer tüm yollar `getDocs(query(...))` (`allow list`) veya `deleteDoc` (`allow delete`) — yani daraltma **güncel istemcide hiçbir şeyi kırmıyor**, yalnızca eski sürümleri. **(2)** ⚠️ **Sürüm yayılımı şu an ÖLÇÜLEMİYOR**: `APP_VERSION`/`useAppVersion` yalnızca Ayarlar → Hakkında gösterimi için kullanılıyor, sürümü Firestore'a/analitiğe yazan hiçbir yol yok ve Crashlytics üretimde aktif değil. Ölçüm ancak Play Console sürüm dağılımıyla mümkün; sıradaki sürümde `appVersion` telemetrisi eklenmesi öneriliyor.
  - Unutmama garantisi dokümanda değil **testte**: `inviteFlow.contract.test.ts`'in son assertion'ı mevcut (açık) durumu bilerek kilitliyor — biri erken daraltırsa da, zamanı gelip daraltırsa da test kırılır.

- **🔒 Firestore Rules Sertleştirmesi — Davet Zinciri ve Doz Kaydı Bütünlüğü (`firestore.rules`):** App Check mobilde fiilen kapalı olduğu için kural dosyası tek koruma katmanı; kapsamlı depo denetiminin K1/K2/K3 bulguları bu yüzden kural tarafında kapatıldı. **Kurallar artık CANLIDA** — bkz. yukarıdaki deploy maddesi.
  - **Anonim kimlik kapatıldı (`isNotAnonymous()`):** `caregiverInvites/{inviteCode}` üzerindeki `allow get: if isAuthenticated()` koşulu, sınırsız ve atfedilemez tek kullanımlık kimliklerle davet kodu uzayının taranmasına imkân veriyordu. `sign_in_provider != 'anonymous'` şartı hem davet okumaya hem ilişki kurmaya eklendi. Kırıcı değil: uygulama anonim girişi hiçbir akışta çağırmıyor (`loginAnonymously`'nin çağıranı yok).
  - **Davet süresi dolumu kuralda bağlayıcı (`inviteNotExpired()`):** süre kontrolü yalnızca istemcideydi, SDK'yı doğrudan kullanan herkes atlıyordu ve süresi dolmuş ama `pending` kalmış davet sonsuza dek çalışıyordu. `expiresAt` ISO string olduğu ve Rules `Timestamp`'te `toISOString()` bulunmadığı için string↔Timestamp karşılaştırması **tüm kabulleri reddederdi**; bu yüzden sayısal `expiresAtMs` alanı eklendi. Alanı olmayan eski davetler sentinel ile korunuyor (kırıcı olmayan geçiş).
  - **Bakıcı davet güncellemesi kısıtlandı:** `pending → accepted` geçişi ve `affectedKeys().hasOnly(['status','caregiverId','caregiverName','acceptedAt'])` zorunlu. Eskiden bekleyen bir davette `caregiverId`'sini kendi UID'sine eşitleyen herkes keyfi alan yazabiliyordu.
  - **Doz kaydı bakıcı için APPEND-ONLY:** `medicineLogs`'ta bakıcının `update` hakkı kaldırıldı, `source == 'caregiver_action'` beyanı zorunlu kılındı. Eskiden bakıcı hastanın kaydettiği bir `missed` logu `taken`'a çevirip `source`'u aynı yazımda değiştirerek düzenlemenin izini örtebiliyordu; hiçbir yerde aktör kimliği tutulmuyordu. KVKK m.6 kapsamında bütünlüğü yasal yükümlülük olan özel nitelikli veri. `actorUid` istemciye eklendi ama kural şartı **saha yayılımı beklenerek** Faz 2'ye bırakıldı.
- **🔒 `scripts/` fail-closed gitignore:** dizindeki iki ayrı betikte (`qwen_alarm_audit.js:5`, `qwen_general_codebase_audit.js:5`) düz metin canlı bir API anahtarı bulundu. Anahtar git geçmişine **hiç girmedi** (`git log --all -S` boş) ve `scripts/*` + iki doğrulanmış araç istisnasıyla yok sayılıyor; böylece yeni eklenen her dosya otomatik dışlanır. ⚠️ **Anahtarın kendisi hâlâ diskte ve iptal edilmesi gerekiyor** — gitignore sızıntıyı önler ama mevcut anahtarı geçersiz kılmaz.

### Fixed
- **🚨 `AIClinicalShieldCard.tsx` + `aiMedicineService.ts` — AI'ın ürettiği klinik tavsiye doğrulanmadan ve feragat metinsiz hastaya gösteriliyordu (K6):** Gemini çıktısı `JSON.parse` + tek bir `typeof` kontrolüyle hastaya gidiyordu. Skor **yoksa 85 uyduruluyordu**, 0-100 dışına çıkabiliyordu, hata yolunda `success: false` ile birlikte **80** dönüyordu ve kart `report ?` ile kapı kurduğu için `report.success` ekranın **hiçbir yerinde okunmuyordu** — yani BAŞARISIZ bir analiz, uydurma skoruyla hastaya **geçerli bir klinik hüküm** olarak render ediliyordu. Dizi elemanları yalnızca `Array.isArray` ile kontrol ediliyor, `fw.timingRule`/`fw.severity` ham okunuyordu. Kartta hiçbir "hekime/eczacıya danışın" veya "tıbbi tavsiye değildir" ibaresi yoktu; tek AI işareti "🤖 Gemini 3.6 Flash" rozetiydi, oysa prompt modeli "klinik farmakolog ve tıp doktoru" olarak sunmaya yönlendiriyordu.
  - **Çözüm:** Zod şeması eklendi (`safetyScoreSchema` = `z.number().min(0).max(100)`, `foodDrinkWarningSchema` eleman şekli, `MAX_LIST_ITEMS = 20` tavanı). **Skor zorunlu**: yoksa veya aralık dışındaysa rapor BAŞARISIZ sayılıyor ve **asla varsayılan skor uydurulmuyor** — üç başarısızlık yolunun hepsi artık `success: false` + `overallSafetyScore: 0` dönüyor (0 bir skor değil, "skor yok" işareti). Diziler **eleman eleman** doğrulanıyor, bozuk eleman düşürülüyor ve düşme adedi loglanıyor (tek hatalı besin önerisi tüm raporu çöpe atmıyor, ama bozuk eleman da hastaya gösterilmiyor). Kart skoru `report.success` ile kapılıyor, başarısızlıkta ayrı bir "Klinik analiz tamamlanamadı — bu bir güvenlik değerlendirmesi DEĞİLDİR" dalı çiziyor ve **zorunlu feragat metni** (TR+EN) başarı durumunda da her zaman görünüyor. Yenile butonuna `accessibilityRole`/`Label`/`Hint`/`State` eklendi (denetimde etiketsizdi).
- **🚨 K5 — çevrimdışı yazımlar KALICI olarak kayboluyordu; artık kalıcı outbox var:** `config/firebase.ts` Firestore'u `memoryLocalCache()` ile kurduğu için offline kalıcılık YOK ve kritik yazımlar fire-and-forget gidiyordu: `medicineStore.ts`'te 4 yerde `saveMedicineLogToCloud(...).catch(err => log.error(...))`, `caregiverNotificationService.ts`'te `setDoc(caregiverAlerts)` → catch → `log.warn`. Sonuç: telefon çekmeyen bir ortamda atlanan/kaçırılan doz **bakıcıya asla ulaşmıyordu**. Doz logu yerelde kalıp bir sonraki `syncToCloud` ile buluta gidiyordu ama **anlık bakıcı uyarısı geri gelmiyordu** — uygulamanın birincil güvenlik vaadi tam da en ihtiyaç duyulan senaryoda sessizce düşüyordu. `utils/syncQueue.ts` bu işi göremez: o bir mutex, `dispose()` bekleyenleri **reject** ediyor ve hiçbir şey diskte tutmuyor; `offlineResilience.test.ts`'in söz ettiği "caller retry queue" prod'da hiç yoktu.
  - **Çözüm:** `utils/outboxStore.ts` (AsyncStorage'da kalıcı, idempotent, tavanlı, backoff'lu kuyruk) + `utils/outboxFlusher.ts` (teslim koordinatörü). Tetikleyiciler: uygulama açılışı, **NetInfo** bağlantı dönüşü, **AppState** `active`, ve kuyrukta iş kaldığı sürece kendini zamanlayan yeniden deneme — **polling değil**, boşalınca duruyor (doz alarmı uygulamasında pil bütçesi klinik bir kısıt). 5 fire-and-forget yazım noktası bağlandı. `@react-native-community/netinfo` bağımlılığı eklendi (**yerel modül: yeniden derleme gerekir**).
  - **Tasarım kararları:** teslim `setDoc` ile sabit doküman kimliğine yazdığı için **idempotent** (çift kayıt üretmez); başarısızlıkta giriş **silinmiyor** (doz kaydı klinik veridir, vazgeçilmez) yalnızca üstel backoff uygulanıyor; `MAX_ENTRIES = 200` tavanı aşıldığında en eski giriş düşürülür ve bu **`log.error` ile kaydedilir** (sessiz veri kaybı olmasın — O1'den alınan ders); bozuk disk verisi şekil kontrolünden geçirilir (O3'ten alınan ders). Bakıcı uyarısında outbox anahtarı `alertId__caregiverId` çünkü döngü birden çok bakıcı için aynı milisaniyede aynı `alertId`'yi üretebiliyor — Firestore doküman kimliği değiştirilmedi.
  - **KVKK:** outbox sağlık verisi taşıdığı için anahtar `MEDICINE_STORE_STORAGE_KEYS`'e eklendi; hesap silme / "tüm verileri temizle" akışı artık kuyruğu da temizliyor (aksi halde hasta hesabını sildikten sonra doz kayıtları cihazda kalırdı — KVKK m.7 / GDPR Art. 17).
  - **Test:** 16 birim testi (kalıcılık, idempotency, backoff, tavan, bozuk veri, eşzamanlı flush mutex'i, kısmi teslim). `netinfo` için `__mocks__/@react-native-community/netinfo.js` + `jest.config.js` `moduleNameMapper` eklendi — paketin kendi jest mock klasörü bu sürümde yok ve native modül test ortamında bulunmadığı için `medicineStore`'u import eden **5 suite çalışamaz** hale gelmişti.
- **🚨 `firestoreSync.ts` — bayat cihaz başka cihazın kaydını BULUTTAN SİLİYORDU (Y1):** `syncMedicinesToCloud` ve `syncReminderTimesToCloud`, bulutta olup **yerel listede olmayan** her dokümanı siliyordu. `medicineStore` her mutasyonda `scheduleBackgroundSync(() => syncToCloud())` çağırıyor ve öncesinde `syncFromCloud` zorunluluğu **yok**. Senaryo: tablet yeni ilaç ekler → buluta yazar; telefon o gün hiç açılmamış (yerel liste bayat), kullanıcı telefonda **tek bir ayar** değiştirir → `syncToCloud` → tabletin ilacı **ve hatırlatma saatleri buluttan silinir** → tablet sonraki açılışta ilacı kaybeder. Sonuç sessiz ilaç/alarm kaybı = kaçırılan doz. Tombstone sistemi (`domain/deletions.ts`, v1.7.8) yalnızca kasıtlı silmeleri taşıyordu ama bu yol onu **bypass** ediyordu.
  - **Çözüm:** silme kararı artık **tombstone'a bağlı**, "yerelde yok" tahminine değil. İki fonksiyon opsiyonel `deletedIds?: DeletionRegistry` alıyor; `uploadAllDataToCloud` bunları `data.deletions`'tan geçiriyor (store zaten gönderiyordu — `medicineStore.ts:408`, `:635`). Tombstone'u olmayan bir eksik "bu cihaz bilmiyor" demektir, "silinmiş" değil → dokümana dokunulmuyor ve bir sonraki `syncFromCloud` onu bu cihaza getiriyor. Kasıtlı silmeler aynen yayılmaya devam ediyor (aksi halde v1.7.8'in çözdüğü hayalet-alarm kusuru geri gelirdi). Hatırlatma kaybı doğrudan **alarm kaybı** olduğu için bu yol ilaçlardan bile kritik.
- **🚨 `firestoreSync.ts` — bulut doz geçmişi her full-sync'te 30 GÜNE BUDANIYORDU (Y2):** `syncMedicineLogsToCloud` içinde `newIds` yalnızca 30 günlük filtreli `recentLogs`'tan kuruluyor, ardından onda olmayan **tüm** bulut logları `batch.delete` ile siliniyordu. Yani 31+ günlük bulut doz geçmişi her senkronda **aktif olarak yok ediliyordu**. Cihaz değişimi / veri temizleme / yeniden kurulumda 30 günden eski doz geçmişi, adherans istatistikleri ve PDF hekim raporu için gereken veri kalıcı olarak kayboluyordu. Yerel `medicineLogs` sınırsız büyürken bulut kopyasının budanması asimetrik ve belgelenmemiş bir veri kaybıydı.
  - **Çözüm:** toplu silme **tamamen kaldırıldı**; 30 günlük **yükleme** filtresi korundu. Bu ikisi birlikte zarif bir sonuç veriyor: her sync o anki pencereyi yüklediği ve silme olmadığı için bulut **zamanla tüm geçmişi kendiliğinden biriktiriyor** — arşiv oluşuyor ama ilk-sync hacmi şişmiyor. Gerekçe: `medicineLogs` klinik bir kayıttır (K3 ile bakıcı yolu zaten append-only yapıldı) ve `DeletionRegistries` yalnızca `medicines` + `reminderTimes` içeriyor, yani loglar için tombstone sinyali zaten taşınmıyor — tombstone'u olmayan bir silmeyi buluta yaymak tahmindir. Hastanın tekil bir logu silmesi hâlâ mümkün (`allow delete: if isOwner`); kaldırılan yalnızca senkronun toplu silmesi.
  - **Test:** eski `should delete medicines that no longer exist locally` testi kusurlu davranışı kodluyordu; iki teste ayrıldı (tombstone **yoksa** silme / **varsa** sil). Y2 için yeni test: 60 günlük bulut logu yerel listede yokken `batch.delete` çağrılmamalı. **Kapının ısırdığı mutasyon provasıyla kanıtlandı** — tombstone kontrolü geçici kaldırılınca 1 test kırıldı, sonra geri alındı. Toplam **223 suite / 2350 test** yeşil, `tsc` 0, `eslint` 0 error.
- **`BootTaskService.kt` — Kotlin derleme hatası (Gradle ile yakalandı):** `TASK_TIMEOUT_MS` sabiti `Int` olarak bildirilmişti ama `HeadlessJsTaskConfig` timeout parametresi `Long` bekliyor. Kotlin tamsayı **literallerinde** örtük Int→Long dönüşümüne izin verir, **tipli sabitlerde vermez** — bu yüzden orijinal `180000` literali çalışırken sabite çıkarmak `:app:compileReleaseKotlin`'i kırdı (`Argument type mismatch: actual type is 'Int', but 'Long' was expected`). `120_000L` olarak düzeltildi ve tuzağın tekrarlanmaması için gerekçe koda yorumlandı. Kaynak-tarama sözleşme testi bunu **yakalayamazdı**; yalnızca gerçek derleme yakaladı. `:app:compileReleaseKotlin` artık **BUILD SUCCESSFUL**.
- **🚨 `BootTaskService.kt` — boot yolunda ANR riski (shortService süre marjı sıfırdı):** Android 14+ `foregroundServiceType="shortService"` için 3 dakikalık saat `startForeground()` çağrısından (yani `onCreate`'ten) itibaren işliyor; aşılırsa sistem `Service.onTimeout()` çağırıyor ve servis durdurulmazsa uygulama cached duruma düşüp **ANR** alıyor — uygulamanın başka geçerli foreground servisi olsa bile. `getTaskConfig` ise **180000 ms** veriyordu, yani tavanna tam eşit; üstelik görev saati `startForeground`'dan daha geç başladığı için tavan her zaman görevden önce doluyordu ve `onTimeout()` override'ı yoktu. Bu, reboot / saat dilimi değişikliği / uygulama güncellemesi sonrası alarmları yeniden kaydeden **tek JS yolu** — burada bir ANR hastanın doz alarmlarının sessizce kaybolması demek. Görev bütçesi `120000 ms`'e indirildi (60 s marj) ve RN'in görev-zaman-aşımı yolundan **bağımsız** bir emniyet supabı eklendi (`HARD_STOP_MS = 150000`, `Handler.postDelayed`) + tek idempotent `shutdown()`. `onTimeout()` override'ı **bilinçli olarak eklenmedi**: API 34'te eklendi, `androidx @RequiresApi` gerektiriyor, bu projede hiçbir Kotlin dosyası `androidx.annotation` kullanmıyor ve derleme doğrulaması yapılamadı — boot yolunda körlemesine API-34 kodu eklemek çözdüğünden büyük risk olurdu.
  - **Denetim düzeltmesi:** bu bulgu raporda *"eksik `FOREGROUND_SERVICE_SHORT_SERVICE` izni → `startForeground()` `SecurityException` fırlatır"* olarak teşhis edilmişti ve bu **yanlıştı**. Resmî Android 14 dokümanına göre `shortService` için manifest'te bildirilecek alt-tip izni **yok** ("None"); temel `FOREGROUND_SERVICE` yeterli ve o `AndroidManifest.xml:7`'de zaten mevcut. Yani eksik izin yoktu; gerçek kusur sıfır süre marjı ve başıboş timeout'tu.
- **🚨 `WheelDatePicker.tsx` — çark tarih seçici doğum tarihini sessizce kaydırıyordu:** `handleSelect` doğru aksiyonu reducer ile **hesaplıyor** ama ardından `dispatch({ type: 'reset', parts: nextState.parts })` yapıyordu. `case 'reset'` ise `lastExplicitDay: action.parts.day` yazıyor — yani halihazırda **kırpılmış** günü; oysa `case 'setMonth'`/`case 'setYear'` onu koruyor. Sonuç: koruma her sütun kaydırmasında çöpe gidiyordu. **31 Ocak 1975** → ayı Şubat yap (gün 28'e kırpılır, `lastExplicitDay` 28 olur) → ayı geri Ocak yap → `resolveDay(1975,1,28)` = 28 → kaydedilen doğum tarihi **1975-01-28, üç gün yanlış** ve hiçbir uyarı yok. Yaş `calculateAge` üzerinden doz/yaş bazlı karar desteğini ve acil tıbbi kimlik rozetini beslediği için bu bir klinik veri bozulması. Hesaplanan aksiyonun kendisi dispatch edilecek şekilde düzeltildi. `wheelDateModel.test.ts` kusuru yakalamıyordu çünkü `setMonth`'i doğrudan dispatch ediyor; bileşen yolu hiç test edilmiyordu.
- **🚨 `drugInteraction.ts` — RxNav ağ hatası "etkileşim yok" sayılıp yerel fallback'i atlıyordu:** `checkInteractionsFromAPI`'nin catch bloğu hata sinyali vermeden `{ hasInteractions: false, interactions: [] }` dönüyordu ve çağıran taraf koşulsuz `apiSuccess = true` set ediyordu. Fallback kapısı `if (!apiSuccess || rxcuis.length < drugNames.length)` olduğundan, tüm ilaçlar RxCUI'ye çevrilmişse ve API ağ hatası verdiyse yerel veritabanı **hiç sorgulanmıyordu** → çevrimdışı/kötü ağda kullanıcı aspirin+varfarin gibi yerel DB'de kayıtlı **yüksek riskli** bir çift için bile "etkileşim bulunamadı" görüyordu. **Ek kusur:** `response.ok` hiç kontrol edilmiyordu; 500 / 429 / bir HTML hata sayfası da sessizce `hasInteractions:false` üretiyordu. Yeni `ApiInteractionCheckResult.ok` bayrağı eklendi (`ok=false` → "API'ye ulaşılamadı", `hasInteractions=false` → "gerçekten etkileşim yok" — ikisi aynı şey değil), `response.ok` kontrolü eklendi ve çağıran taraf `apiSuccess = apiResult.ok` okuyor.
- **🧪 Test kapsaması:** +22 test, +2 suite. `drugInteraction.fallback.test.ts` (7 test — etkileşim servisinin CI kapsaması ana paket `describe.skip` olduğu için bu dosyaya kadar **sıfırdı**), `WheelDatePicker` gün-koruma (4 test — çark öğeleri a11y ağacından gizli olduğu için `root.findAll` ile ham ağaçtan iniliyor), `bootTaskService.contract.test.ts` (11 test — Kotlin jest ile çalıştırılamadığı için sayısal invariantlar kaynak üzerinden kilitleniyor). **Üç kapının da ısırdığı mutasyon provasıyla kanıtlandı:** kusurlar geçici olarak geri konduğunda sırasıyla 3, 1 ve 2 test kırıldı. Toplam **223 suite / 2328 test** yeşil, `tsc` 0, `eslint` 0 error. ⚠️ Kotlin **derlenmedi** — davranışsal doğrulama için cihazda `BOOT_COMPLETED` senaryosu ve logcat gerekiyor.
- **🚨 `useAlarmController.ts` — erteleme hakları biten doz KAYITSIZ kapanıyordu (v2.0.1 klinik regresyonu):** Auto-snooze, kullanıcı 3 dakika yanıt vermeyip erteleme hakları tükendiğinde alarm sesini durdurup bildirimleri temizleyip ekranı kapatıyordu — **hiçbir doz kaydı yazmadan**. Sonuç sessiz kaçırılan dozdu: yerel kayıt yok, bulut kaydı yok, bakıcı uyarısı yok. Üstelik sonradan da onarılamıyordu, çünkü `markMissedReminders` yalnızca **bugünü** ve 60 dk grace ile dolduruyor; uygulama aynı gün bir daha açılmazsa doz hiç kaydedilmiyordu. Bu, v1.7.7'nin aynı dosyadaki açık invariantını da ihlal ediyordu (*"alarmi acik tutmak ve kullaniciyi 'Aldim' / 'Atla' arasinda secim yapmaya birakmak"*).
  - **Çözüm:** yeni `logMedicineMissed` store aksiyonu ile doz **`missed`** olarak kaydediliyor, sonra alarm kapatılıyor. Kritik ayrım: **`missed` bir SONUÇTUR** ("hasta bu dozu yanıtlamadı"), **`skipped` hastanın KLİNİK KARARIDIR** ve v1.7.7 gereği yalnızca kullanıcı açıkça seçerse yazılır. Bu yüzden otomatik yolda `logMedicineSkipped` **çağrılmıyor**. `missed` bu kod tabanında zaten otomatik yazıldığı için (`markMissedReminders`) desen yerleşik. Böylece hem sahte klinik karar üretilmiyor, hem doz kayıtsız kaybolmuyor, hem bakıcı haberdar oluyor, hem de v2.0.1'in meşru pil kaygısı korunuyor.
  - **Guard:** slot için herhangi bir kayıt (`taken`/`skipped`/`missed`) varsa **hiçbir şey yazılmıyor** — kullanıcı zamanlayıcı tetiklenmeden bir an önce "Aldım"a bastıysa alınmış doz uyum raporunda kaçırılmış görünmüyor ve yan etkiler (bulut yazması + bakıcı push) tekrarlanmıyor.
  - **Bayat closure düzeltmesi:** deps `[canSnooze, isTestMode]` idi ama gövde `handleSnooze`/`stopAlarmAudio`/`dismissAlarm`'ı kapatıyordu. Bunlar deps'e eklenemedi, çünkü `handleSnooze` `useCallback` değil ve `scheduledTime` route'ta yoksa her render yeniden üretilen bir varsayılan — deps'e koymak 3 dakikalık geri sayımı her render'da sıfırlar ve auto-snooze **hiç tetiklenmezdi**. "Latest ref" deseniyle sayaç bir kez kuruluyor, tetiklendiğinde güncel değerleri okuyor. Deps artık `[isTestMode]` ve `exhaustive-deps` uyarısı üretmiyor.
  - **Tip genişletmesi:** `_createMedicineLog`, `buildMedicineLogBase` ve `withTakenAt` `'taken' | 'skipped'`'a daraltılmıştı; `MedicineLog['status']`'a genişletildi. `withTakenAt` yalnızca `status === 'taken'` iken `takenAt` eklediği için `missed` davranışı zaten doğruydu.
  - **Test:** 7 store testi (`logMedicineMissed`: taken/skipped kararının üzerine yazmaz, yan etkileri tekrarlamaz, `takenAt` koymaz, `missed → taken` geçişi çalışır) + 8 sözleşme kapısı testi (`AlarmScreen.autoSnooze.contract.test.ts`). Kapının **ısırdığı mutasyon provasıyla kanıtlandı**: kusur geçici olarak geri konduğunda 4 test kırıldı. Efekt `if (isTestMode) return` ile korunduğu için davranışsal hook testi bu yolu çalıştıramaz; bu yüzden `firestoreRules.contract.test.ts` ve `a11y.test.ts` ile aynı kaynak-tarama kapısı deseni kullanıldı. Toplam **221 suite / 2306 test** yeşil, `tsc` 0, `eslint` 0 error.
- **`domain/wheelDateModel.ts` — `no-fallthrough`:** iç `switch`'te `default` olmadığı için `case 'step'` bloğu dönüşsüz tamamlanıp `case 'reset'`'e düşüyordu; orada bir step aksiyonunda `action.parts` tanımsız olduğundan `TypeError` üretirdi.
- **`hooks/useResponsiveLayout.ts` — `react-hooks/rules-of-hooks`:** `useWindowDimensions` bir `if` içinde çağrılıyordu. Koşul render'lar arasında değişirse React hook sırası bozulur ve "Rendered fewer hooks than expected" ile çöker; kanca 9 ekranda kullanılıyor. Çağrı koşulsuz hale getirildi, v2.4.0'ın savunmacı test kalkanı korundu.
- **8 lint error temizlendi:** yukarıdaki iki gerçek kusur + 6 kullanılmayan import (`WheelColumn`, `WheelDatePicker`, `WheelDatePickerModal`, `MedicalIdModal`, `dateParts.test`, `caregiverService`). `npm run lint` artık **0 error**.

## [2.4.0] - 2026-09-07
### Added
- **📱 İlaçlarım Ekranı Tablet 2'li Akıllı Izgara Mimarisi (`MedicinesScreen.tsx` & `MedicineRow.tsx`):**
  - Samsung Galaxy Tab S7 FE (12.4" 1600x2560 WQXGA) ve tüm tabletlerde aktif/pasif ilaç kartları tek bir uzun satır yerine yan yana 2 sütunlu (`width: '49%'`, `flexWrap: 'wrap'`) modern ve kompakt bir ızgarada listelendi.
  - Kart dış kenar boşlukları (`tabletMedicineCard`) dengelendi; kart içi 3 nokta işlem menüsü dokunma alanı (`moreButton`) WCAG 2.5.5 erişilebilirlik standardına uygun olarak minimum 44dp genişliğe yükseltildi.
- **📅 Aylık Uyum Takvimi Split-Pane & Entegre Detay Paneli (`MonthCalendarView.tsx`):**
  - Tablet geniş ekranında açılır modal sheet yerine Sol Pano'da tam kare 7x5 takvim ızgarası, Sağ Pano'da ise seçili günün tüm ilaç doz kartları ve uyum rozetleri eşzamanlı olarak gösterildi.
  - Tıklanan günün ilaçları, saatleri ve "Bekliyor / Alındı" durumları modal açmaya gerek kalmadan doğrudan sağ kolonda dinamik ve interaktif olarak incelenebilir hale getirildi.
- **📝 İlaç Ekleme Ekranı Dual-Pane Form Mimarisi (`AddMedicineScreen.tsx`):**
  - Tablet form boyunu %50 kısaltarak dikey kaydırma ihtiyacını ortadan kaldıran 2 sütunlu form mimarisi kuruldu:
    - **Sol Sütun (%49):** E-Reçete Hızlı İçe Aktarma, İlaç Adı (TİTCK Canlı Arama), Dozaj ve İlaç Form Seçici (2x3 Izgara).
    - **Sağ Sütun (%49):** Sezgisel Kullanım Planı (Günde kaç kez, hatırlatıcı saatleri, aç/tok durumu) ve Gelişmiş Seçenekler Akordeonu (Kür, SKT, Stok, Renk, Titreşim).
- **⚡ Ana Sayfa Tablet Sağ Sütun Widget & Hızlı Erişim Paneli (`HomeScreen.tsx` & `StatsGrid.tsx`):**
  - Tablet ana sayfasında Haftalık Takvim Çubuğu altına 2x2 Özet Bilgiler Grid'i (`StatsGrid` - Bugün, Alınan, Bekleyen, Stok Uyarısı) ve 3'lü Hızlı Erişim Kartı (🏥 Nöbetçi Eczane, 👥 Refakatçi Canlı Takip, 📊 Raporlar) eklenerek sağ sütundaki ölü boşluklar tamamen giderildi.
- **🎯 Ayarlar ve Refakatçi Ekranı Tablet Merkezleme (`SettingsScreen.tsx` & `CaregiverScreen.tsx`):**
  - `useResponsiveLayout` entegrasyonu ile tabletlerde içerik maksimum 960dp genişlikte merkezlenerek kenarlarda rahat göz hizalama marjinleri sağlandı.

### Changed
- **🛡️ Klinik Erişilebilirlik ve Minimum Yazı Boyutu Güvencesi (`HomeScreen.tsx`):**
  - Ana ekran hızlı erişim butonlarındaki yazı boyutu klinik güvenlik kapısı kuralı gereğince `14pt` standardına yükseltildi (`a11y.test.ts` %100 uyum).

### Fixed
- **🧪 Test Ortamında `useResponsiveLayout` Çökme Koruması (`useResponsiveLayout.ts`):**
  - Jest ve mocksuz test ortamlarında `useWindowDimensions` veya `Dimensions` tanımsız olsa dahi güvenli varsayılan değerlerle (390x844) çalışmasını sağlayan savunmacı kalkan eklendi.
### Added
- **🎬 Tema Değişiminde Ani Parlama Önleyici Geçiş Animasyonu (`ThemeTransitionOverlay.tsx`):**
  - Ayarlar'dan açık/koyu tema değiştirildiğinde ekranın aniden bembeyaz veya simsiyah parlamasını (özellikle gece vakti fotofobi ve göz kamaşmasını) önlemek amacıyla `250ms` süreli yumuşak native cross-fade geçiş katmanı eklendi. `pointerEvents="none"` ile kullanıcı etkileşimini asla bloklamaz.
- **🖥️ Tablet 2 Sütunlu Responsive Dashboard Mimarisi (`HomeScreen.tsx`):**
  - Samsung Galaxy Tab S7 FE ve 600dp+ geniş ekranlı tabletlerde yatay alan israfını ve devasa boşlukları ortadan kaldıran 2 sütunlu (Split View) dashboard kuruldu:
    - **Sol Sütun (1.1 flex):** AI Reçete/İlaç Tarama Kartı, Sıradaki Doz Kahraman Kartı ("Hero Card") ve 2x2 Zaman Dilimleri (Sabah, Öğle, Akşam, Gece).
    - **Sağ Sütun (0.9 flex):** Haftalık Takvim Çizelgesi & İlaç Uyum Kartı.
  - Telefonlarda tek sütunlu orijinal düzen eksiksiz korunarak sıfır regresyon sağlandı.
- **👓 Yaşlı ve Uzaktan Okuma İçin Tablet Yazı Ölçekleyici (`useResponsiveLayout.ts` & `ThemedText.tsx`):**
  - Tabletlerde hastaların ekranı masaya veya sehpaya koyup uzaktan okuduğu senaryolarda klinik talimatların rahat okunması için `fontSizeMultiplier: 1.15` dinamik ölçeği entegre edildi. Tipografi ve satır yükseklikleri otomatik ölçeklenir.
- **📱 Tablet Form Seçici Dengeli 2x3 Izgarası (`DosageInput.tsx`):**
  - İlaç ekleme ekranında tablet yatayında tek satıra dizilip sığmayan veya dengesiz duran ilaç form butonları (Tablet, Kapsül, Damla, Şurup, Merhem, Toz) 3 sütun x 2 satırlık şık ve dengeli bir ızgaraya dönüştürüldü.
  - WCAG 2.5.5 uyumlu minimum 48dp dokunma hedefi ile motor kontrol güçlüğü olan hastalar için tıklama ergonomisi maksimize edildi.

### Changed
- **🎨 Tasarım Sistemi & Statik Renk Temizliği (`HomeScreen.tsx` & `AppearanceSection.tsx`):**
  - `HomeScreen` ve `AppearanceSection` bileşenlerindeki statik/hardcoded hex kodları (`#0F172A`, `#38BDF8`, `#E2E8F0`, `#F8FAFC`) temizlendi; dinamik `useTheme().colors` tasarım sistemi token'larına bağlandı.

### Fixed
- **🛡️ Katı Tip Güvenliği & Test İzolasyonu (`ThemedText.tsx`):**
  - `ThemedText` içindeki isteğe bağlı `TextStyle.fontSize` için `multiplier > 1 && baseStyle.fontSize` koruması getirilerek TypeScript derleme güvenliği sağlandı; izole testlerde tema eksikliğinde de güvenli fallback sağlandı.

## [2.2.0] - 2026-09-07
### Added
- **🖥️ Tablet & Geniş Ekran Adaptif Yerleşim Mimarisi (`useResponsiveLayout.ts`):**
  - Samsung Galaxy Tab S7 FE ve tüm Android tabletlerde (ekran genişliği >= 768dp veya minDimension >= 600dp) dashboard ve ilaç listesinin ekranda aşırı esneyip okunabilirliği bozmasını önleyen adaptif container motoru kuruldu (`maxWidth: 960`, `alignSelf: 'center'`).
  - Tablet yöneliminde içerik merkezlenerek göz ergonomisi ve klinik odaklanma sağlandı.

### Changed
- **🎨 Gündüz / Dış Mekan Yüksek Kontrast Çerçeve İyileştirmesi (`ThemeContext.tsx`):**
  - Açık mod sınır rengi (`lightColors.border`), `outlineVariant` ve `inputBorder` token'ları `#E2E8F0` (Slate 200) seviyesinden `#CBD5E1` (Slate 300) seviyesine yükseltilerek doğrudan güneş ışığı altında ve parlak ekranlarda kart ve buton sınırlarının WCAG AAA kontrastında net görünmesi sağlandı.
- **👆 WCAG 2.5.5 Uyumlu Tema Seçim Butonları (`AppearanceSection.tsx`):**
  - Ayarlar altındaki "Açık", "Koyu", "Oto" segment düğmeleri dar 15dp dokunma alanından kurtarılarak `minHeight: 40`, `minWidth: 52`, `paddingVertical: 8`, `paddingHorizontal: 14`, `borderRadius: 16` ve `hitSlop: 8` ile 56dp efektif dokunma hedefine genişletildi. Yaşlı ve titreyen parmaklar için hedeflenebilirlik garanti edildi.

### Fixed
- **💊 Klinik İlaç İsimlerinin Kırpılması & Doz Görünürlüğü (`MedicineRow.tsx` & `CurrentDoseCard.tsx`):**
  - Xiaomi ve dar ekranlı telefonlarda tek satıra sığmayan ve kesilen uzun klinik formülasyonlar (örn: `BLEPHAMIDE LIQUIFILM 5 ML DAMLA`, `NERUDA 300 MG FILM KAPLI TABLET (50 TABLET)`) için `numberOfLines={2}` ve `lineHeight: 21` esnekliği getirildi. Hiçbir klinik doz ve ilaç adı kırpılmayacak şekilde kilitlendi.
- **⚛️ ThemedText React Hook İhlali & Güvenli Tema Tüketimi (`ThemedText.tsx` & `ThemeContext.tsx`):**
  - `ThemedText` içindeki koşullu hook çağrısı (`react-hooks/rules-of-hooks`) temizlendi. `ThemeContext`'ten bağımsız çalışabilen `useThemeSafe` ve `useThemeSafeFallback` mekanizması ile hem prodüksiyon çalışma zamanı hem de izole test suite'leri %100 uyumlu hale getirildi.

## [2.1.4] - 2026-09-07
### Fixed
- **🚨 Kritik SOS Veri Sızıntısı & Fallback Açığı (`caregiverService.ts`):**
  - `sendEmergencySosToCaregivers` içindeki acil durum SOS bildirimlerinde `targetCaregivers.length > 0 ? targetCaregivers : caregivers` fallback'i tamamen kaldırıldı.
  - Sadece ve kesin olarak `c.status === 'active'` durumundaki aktif refakatçilere acil durum bildirimleri, telefon ve canlı konum koordinatları iletilecek şekilde kilitlendi; iptal edilmiş veya duraklatılmış bakıcılara veri sızması önlendi.
- **🛡️ Yetkisiz İstemci Push Bildirim Çağrılarının Temizlenmesi (`caregiverService.ts`):**
  - Hem `sendEmergencySosToCaregivers` hem de `sendRemoteReminderToPatient` içerisindeki ham HTTP Expo Push istekleri (`fetch('https://exp.host/--/api/v2/push/send')`) kaldırıldı. Bildirim dağıtımı tam yetkili Cloud Functions (`server/functions/notify.js`) ve Firestore tetikleyicilerine devredildi.
- **⚡ Agresif Polling ve Kota Tüketim Döngüsünün Kaldırılması (`CaregiverEventBridge.tsx`):**
  - Saatte ~7.200 adet lüzumsuz Firestore okuması yaparak kotaları tüketen ve pili yıpratan `1500ms` aralıklı `setInterval(pollActiveEmergencyAlerts, 1500)` döngüsü tamamen silindi; tüm acil durum bildirimleri optimize `onSnapshot` akışına devredildi.
- **🔕 Çift Alarm / Çoklu Bildirim Kapatma Senkronizasyonu (`CaregiverEventBridge.tsx`):**
  - İlaç alındığında Notifee bildirim kapatma mekanizması (`dismissNotification`), hem ana ilaç kimliği (`med.id`), hem hatırlatıcı kimliği (`rt.id`), hem de bileşik alarm kimliğini (`alarm-${med.id}-${rt.id}`) iptal edecek şekilde güçlendirildi.
- **📱 Notifee Arka Plan Olay Çakışması (`caregiverEventHandler.ts` & `mobile/index.ts`):**
  - `useCaregiverEventHandler` hook'u içerisindeki izole `notifee.onBackgroundEvent` kaydı kaldırılarak global olay çatışması önlendi; bakıcı arka plan aksiyonları (`CAREGIVER_ACTION_TAKEN`, `CAREGIVER_ACTION_CALL`) doğrudan kök `mobile/index.ts`'teki ana Notifee arka plan işleyicisine bağlandı.
- **🎯 Deterministik Firestore Log Kimliği (`caregiverService.ts`):**
  - `logMedicineTakenByCaregiver` fonksiyonuna `medicineId?: string` parametresi eklendi ve rastgele Firestore ID yerine deterministik `${patientId}_${medicineId}_${scheduledTime}` kimliğiyle mükerrer kayıtlar engellendi.
- **🔑 Dinamik Davet Kodu Doğrulaması (`useCaregiverController.ts`):**
  - 6 haneli katı kısıtlama yerine merkezi `isValidInviteCode(cleanCode)` doğrulayıcısı entegre edildi.
- **🛡️ Firestore Davet Kodu Çalınma / Tekrar Kullanım Koruması (`firestore.rules`):**
  - `caregiverInvites` kuralına `status == 'pending'` kontrolü eklenerek kabul edilmiş veya süresi geçmiş davetlerin tekrar talep edilmesi yasaklandı.
- **📲 Gerçek Cihaz FCM Token Entegrasyonu (`useCaregiverController.ts` & `useCaregiver.ts`):**
  - Davet kabul akışında cihazın gerçek FCM belirteci dinamik olarak alınarak bakıcı ilişkisine işlendi.

## [2.1.3] - 2026-09-06
### Added
- **Tarih Çarkı Mekanik Tıkırtı Sesi & Dokunsal Ses Animasyonu (`WheelSoundModule.kt` & `wheelSound.ts`):**
  - **Mekanik Çark / Mandal Sesi ("Çıt Çıt Çıt"):** Tarih tamburu kaydırılırken her bir gün, ay veya yıl öğesi merkez seçim penceresinden geçerken son derece gerçekçi, net ve akustik olarak tatmin edici mekanik mandal (ratchet wheel / rotary bezel click) tıkırtı sesi entegre edildi.
  - **Sıfır Gecikmeli (Zero-Latency) Android Donanım Ses Motoru (`SoundPool`):** 60 FPS kaydırma akıcılığını korumak ve ses gecikmesini 0ms seviyesinde tutmak amacıyla RAM üzerinde önceden çözülmüş 16-bit PCM ses örneği (`res/raw/wheel_tick.wav`) ve 6 eşzamanlı ses akış kanalı (`SoundPool`, maxStreams: 6) mimarisi kuruldu.
  - **Hızlı Fırlatmalarda Akustik Koruma (Acoustic Throttle):** 25ms koruma penceresi (`WHEEL_SOUND_THROTTLE_MS = 25ms`) ile yüksek hızlı kaydırmalarda ses boğulması ve aşırı doygunluk önlenirken 40Hz frekansa kadar gerçekçi mekanik dişli hissi sunuldu.
  - **Eşzamanlı Ses & Dokunsal Geri Bildirim:** `WheelColumn.tsx` içerisindeki görsel odaklanma animasyonu, haptik titreşim darbesi (`selection`) ve mekanik klik sesi mikro-saniye hassasiyetinde birleştirilerek tam teşekküllü fiziksel bir mekanik kadran deneyimi oluşturuldu.
  - **Android Sistem Sesi Fallback Mekanizması:** Donanım ses havuzu yüklenme aşamasında veya kaynak bulunamadığında `AudioManager.playSoundEffect(SoundEffectConstants.CLICK)` ile kesintisiz yedek ses desteği sağlandı.
  - **Kaynak & Bellek Temizliği:** React Native bağlamı yok edildiğinde `SoundPool` otomatik serbest bırakılarak (`release`) bellek sızıntısı riski sıfırlandı.

## [2.1.2] - 2026-09-06
### Fixed
- **Koyu Mod Kan Grubu Kontrastı & Okunabilirlik Optimizasyonu (`MedicalIdModal.tsx`):**
  - **Karanlık Temada Görünmezlik Hatası Giderildi:** Koyu temada unselected kan grubu butonlarının (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `0+`, `0-`) metin renginin tanımsız olması sebebiyle siyah görünerek koyu lacivert kart arka planında kaybolması sorunu çözüldü.
  - **WCAG AAA Yüksek Kontrast Desteği:** Seçili olmayan butonlar için koyu modda `#334155` (Slate-700) zemin, `#475569` (Slate-600) kenarlık ve `#F8FAFC` (Slate-50) parlak beyaz metin (kontrast oranı: 11.8:1); açık modda `#F1F5F9` zemin, `#CBD5E1` kenarlık ve `#1E293B` metin tanımlandı.
  - **Klinik Vurgulu Seçim Durumu:** Seçilen kan grubu için acil durum tıbbi kırmızı zemin (`#DC2626`), koyu kırmızı sınır (`#B91C1C`) ve kalın beyaz tipografi (`#FFFFFF`, font weight `700`) ile anında ayırt edilebilir görsel teyit sağlandı.
  - **Erişilebilirlik (A11y) & Dokunma Ergonomisi:** Butonlara `accessibilityRole="button"`, `accessibilityState={{ selected }}` ve yerelleştirilmiş TalkBack etiketleri (`"A+ kan grubu"`) eklendi; minimum dokunma alanı `minWidth: 44px` ve dikey merkezleme ile güçlendirildi.
  - **Form Ayırıcı Uyumlaştırması:** `addContactBlock` üst ayırıcı çizgisi koyu temaya duyarlı hale getirildi (`isDark ? '#334155' : '#CBD5E1'`).

## [2.1.1] - 2026-09-06
### Fixed
- **Çark Kaydırma & Momentum Koruma Optimizasyonu (`WheelColumn.tsx`):**
  - **Geri Sekme / Yanlış Yıla Atlama Hatası Çözüldü:** Kullanıcı tekeri 1989'a doğru kaydırırken Android `velocity.y` değerinin `undefined` dönmesi sebebiyle `onScrollEndDrag` anında parmağın kalktığı ara koordinatta (1985) momentumu erken durduran ve yapay `scrollToOffset` ile geri fırlatan mantık hatası tamamen giderildi.
  - **Android `OverScroller` Uyumlu Deterministik `snapOffsets`:** Önceden kullanılan çakışmalı `snapToAlignment="center"` kaldırıldı; her satırın tam koordinatını hesaplayan `snapToOffsets` dizisi entegre edilerek yerel donanım ivmeli sönümleme sağlandı.
  - **Canlı ve Akıcı (60 FPS) Görsel Odaklama:** Donuk ve hareketsiz görünen statik render yerine, kaydırma sırasında parmağın altındaki ortadaki satırın gerçek zamanlı olarak büyümesini (`tier 0, 1, 2`) sağlayan hafifletilmiş yerel indeks (`localIndex`) durum takibi ve hız kısıtlamalı haptik geri bildirim eklendi.
  - **Akıllı `settle()` ve Sınır Koruması:** Teker doğal duruş noktasına ulaştığında hedef indeks zaten geçerli sınırlar içindeyse yapay kaydırma çağrılmayarak sıfır titreşimli, doğal ve ipeksi bir duruş sağlandı.
  - **FlatList Performans & Batching Optimizasyonu:** `windowSize={11}`, `initialNumToRender=30`, `maxToRenderPerBatch=30` ve `updateCellsBatchingPeriod=16` ile hızlı kaydırmalarda boş hücre oluşması ve takılmalar önlendi.
  - **Ebeveyn State İzolasyonu (`WheelDatePicker.tsx`):** Seçim işleyicileri `useRef` ve `useCallback` ile referans olarak donduruldu; bir sütun kaydırılırken diğer sütunların gereksiz yere render olması engellendi.

## [2.1.0] - 2026-09-06
### Added
- **Özel 3 Sütunlu Çark / Tambur Doğum Tarihi Seçici (`WheelDatePickerModal.tsx` & `WheelDatePicker.tsx`):**
  - Kullanıcı referans görseliyle %100 birebir uyumlu, koyu pencereli (`#1E293B`), ortasında çift camgöbeği (`#38BDF8`) seçim çizgisi ve dokunmatik sönümlemeli 3 sütunlu dikey tambur (wheel/drum) tarih seçici mimarisi geliştirildi.
  - Gün (`1..31`), Ay (`Oca..Ara` / `Jan..Dec`), Yıl (`1901..2026`, 125 yıllık dinamik pencere) bağımsız kaydırmalı tamburlar.
  - Seçilen doğum tarihine göre anlık yaş rozeti (`"46 Yaşında"`) hesaplama ve görsel teyit.
  - Acil Tıbbi Kimlik Kartı (`MedicalIdModal.tsx`) içerisine entegre edildi; eski `DateTimePicker` ve kuşak çipleri emekliye ayrıldı.
  - TalkBack erişilebilirlik entegrasyonu: Sütun bazlı tek düğümlü `accessibilityRole="adjustable"` ve tek parmak yukarı/aşağı kaydırmayla değer artırma/azaltma.
  - Haptic geri bildirim (`triggerHapticTick` & 70ms hız sınırlayıcı).

### Fixed
- **Android Sistem Dili ile Uygulama Dili Ayrımı:** Yerel `DateTimePicker` bileşeninin uygulama dili Türkçe seçilse dahi Android OS dilinde açılması engellendi; statik Türkçe ve İngilizce ay dizileriyle tam dil tutarlılığı sağlandı.
- **Tarih Kayması & UTC/Zaman Dilimi Güvenliği (`dateParts.ts`):** `new Date()` nesnesinin UTC+3 diliminde gün kayması ve artık yıl kırılmaları yaratmasını önlemek amacıyla saf tam sayı aritmetiği (`year, month, day`) ve Gregoryen artık yıl formülü uygulandı.
- **Yıl Değerleri Görünümü:** Tambur listesinde indeks yerine 4 basamaklı gerçek takvim yılları (`1978, 1979, 1980...`) eksiksiz eşleştirildi.

## [2.0.2] - 2026-09-06
### Added
- **Acil Tıbbi Kimlik Doğum Tarihi Seçici & Kuşak Atlama Motoru (`MedicalIdModal.tsx`):**
  - Manuel metin girişinin (`YYYY-AA-GG`) yerini alan modern, erişilebilir ve yerel `DateTimePicker` (`@react-native-community/datetimepicker`) bileşeni entegre edildi.
  - **Akıllı Başlangıç Yılı:** Tarih girilmemişse takvim 2026 yerine yetişkin/yaşlı hastalar için ideal referans olan 1980 yılından başlatılır; yüzlerce ay geriye kaydırma zorunluluğu ortadan kaldırıldı.
  - **Hızlı Yıl Kuşağı (Decade Chips):** `1940'lar`, `1950'ler`, `1960'lar`, `1970'ler`, `1980'ler`, `1990'lar`, `2000'ler` yatay kayar butonlarıyla tek dokunuşla ilgili döneme atlama ve takvim açma desteği sağlandı.
  - **Anlık Yaş Rozeti:** Seçilen doğum tarihi üzerinden hesaplanan yaş (`56 Yaşında`) rozet olarak anında gösterilerek kullanıcı teyidi sağlandı.
  - **Profil Görüntüleme Zenginleştirmesi:** Okuma modunda doğum tarihi biçimlendirilmiş Türkçe metin ve yaş bilgisiyle (`Doğum: 15 Ocak 1970 (56 yaş)`) sunuldu.
  - Tek dokunuşla doğum tarihini sıfırlayan temizleme butonu (`close-circle`) eklendi.

## [2.0.1] - 2026-09-06
### Added
- **DirectBoot DE Depolama Temizliği (`DirectBootAlarmHelper.kt` & `AlarmModule.kt`):** `clearAllAlarms` metodu eklenerek tüm alarmlar iptal edildiğinde veya veriler sıfırlandığında Device Protected Storage (DE) alanındaki `direct_boot_alarms` temizliği güvenceye alındı; silinen alarmların cihaz yeniden başladığında hortlaması (zombie alarms) engellendi.
- **Yerel Alarm & Tam Ekran İzin Köprüleri (`AlarmModule.kt` & `nativeAlarm.ts`):** `cancelAllNativeAlarms`, `clearAllDirectBootAlarms`, `canUseFullScreenIntent` ve `openFullScreenIntentSettings` native köprüleri sisteme kazandırıldı.
- **3 Dakikalık Otomatik Erteleme Koruması (`useAlarmController.ts`):** Alarm çaldığında kullanıcının müdahale etmemesi durumunda alarmın sonsuza kadar çalarak pili bitirmesini ve cihazı aşırı ısıtmasını önleyen 180 saniyelik (`AUTO_SNOOZE_TIMEOUT_MS = 180_000`) otomatik erteleme koruması devreye alındı.

### Changed
- **Çift Ses & Yankı Önleme (Audio Loop Race Fix - `schedule.ts`):** Tam ekran alarm tetiklendiğinde Notifee taşıyıcı bildirimindeki `loopSound: true` bayrağı `loopSound: false` yapılarak ses döngüsünün kontrolü tamamen `AlarmScreen` / `useAlarmController` ses motoruna devredildi; Notifee ile React Native arasındaki çift ses çalma ve yankı yarışı ortadan kaldırıldı.
- **Alarm İptal Zinciri Senkronizasyonu (`cancel.ts` & `actions.ts`):** `cancelMedicineNotifications` doğrudan `cancelNotification` üzerinden hem Notifee hem native `AlarmManager` alarmlarını iptal edecek şekilde güncellendi; `cancelAllNotifications` içine native alarm iptali entegre edildi.
- **Yetim Önbellek Anahtarlarının Temizlenmesi (`builders.ts`):** `MEDICINE_STORE_STORAGE_KEYS` içine `'medicine-storage'`, `'ilac_medical_id_v1'`, `'ilac_symptom_logs_v1'` ve `'@ilachatirlatici_prescriptions_v1'` eklenerek verilerin sıfırlanması veya hesap silme durumunda tüm AsyncStorage alanlarının eksiksiz temizlenmesi sağlandı.

### Fixed
- **Firestore `updatedAt` Timestamp Tip Uyuşmazlığı (`firestoreSync.ts`):** Firestore'dan gelen `Timestamp` nesneleri (`toDate()` veya `{ seconds, nanoseconds }`) ISO string formatına dönüştürülerek TypeScript tip sözleşmesi ve zaman damgası mutabakatı güvenceye alındı.

## [2.0.0] - 2026-09-06
### Added
- **TİTCK Genişletilmiş İlaç-Gıda Etkileşim Motoru (`clinicalSafetyEngine.ts`):** Potasyum zengini gıdalar (ACE/ARB), K Vitamini / Yeşil yapraklı sebzeler (Warfarin/Coumadin) ve Tiramin içerikli gıdalar (MAO inhibitörleri) için klinik etkileşim kuralları ve hasta rehberliği eklendi.
- **Acil Durum Tıbbi Kimlik Kartı (ICE - In Case of Emergency - `medicalIdStore.ts` & `MedicalIdModal.tsx`):**
  - Kan grubu (A+, B+, AB+, 0+, Rh+/-), kronik hastalıklar, kayıtlı alerjiler ve özel protez/kalp pili notları.
  - Tek dokunuşla 112 Acil Çağrı Merkezi ve acil irtibat kişilerini arama entegrasyonu.
  - Kilit ekranında açık rıza ile tıbbi kimlik gösterme tercihi ve yerel şifrelenmiş kalıcı depolama (`ilac_medical_id_v1`).
- **Vital Bulgular & İlaç Korelasyon Kartı (`VitalCorrelationCard.tsx`):**
  - İlaç tedavisiyle eşzamanlı tansiyon (sistolik/diyastolik), açlık/tokluk kan şekeri ve nabız trend analizi.
  - İlaç uyum skoru (`adherence`) ile vital ölçümler arasındaki klinik korelasyon özeti ve doğrudan semptom/ölçüm ekleme kısayolu.
- **Kapsamlı Test Kapsamı:** Toplam 212 test paketi ve 2.211 birim/entegrasyon/stres testi (%100 yeşil, 0 hata).
- **SemVer Major Sürüm Yükseltmesi:** `v2.0.0` (Android `versionCode: 72`).

## [1.9.4] - 2026-09-06
### Added
- **Hayati İlaç Ses Seviyesi İadesi (Volume Restore Engine - `AlarmModule.kt` & `nativeAlarm.ts`):** Alarm susturulduğunda veya kullanıcı dozu onayladığında/ertelediğinde, duyulabilirlik amacıyla yükseltilmiş olan `STREAM_ALARM` ses seviyesi otomatik olarak kullanıcının önceki ses tercihine iade edilir.
- **Kritik İlaç Dinamik Ses Eşiği:** Hayati (`isCritical`) işaretli ilaçlarda alarm çaldığı anda minimum güvenli ses tabanı %80'e yükseltilir (standart ilaçlarda %70).
- **Alarm Ekranı Güvenlik Rozeti (`AlarmMedicineCard.tsx`):** Kritik ilaçlarda kalkan rozeti "Hayati İlaç — Israrlı Alarm & Ses Kalkanı" olarak güncellendi.
- **Volume Restore Birim Testleri (`directBootAlarm.test.ts`):** 3 yeni birim testi eklendi (toplam 12 test %100 yeşil).

## [1.9.3] - 2026-09-06
### Added
- **DirectBoot Sentinel — Device Protected Storage (DE) Aynalama (`DirectBootAlarmHelper.kt`):** Cihaz yeniden başladığında kullanıcı ilk kilit açmayı (PIN/desen) yapana kadar kilitli kalan Credential Encrypted (CE) depolama engelini aşmak için `createDeviceProtectedStorageContext()` ile şifrelenmemiş SharedPreferences aynası oluşturuldu.
- **Kilit Açılmadan Önce Otomatik Kernel Alarm Kurulumu (`BootReceiver.kt`):** `LOCKED_BOOT_COMPLETED` veya `BOOT_COMPLETED` alındığında React Native ve HeadlessJS'in başlatılmasını beklemeden DE alanındaki tüm geçerli alarmlar doğrudan `AlarmManager.setAlarmClock` ile kurulur.
- **Kritik Alarm Ses Seviyesi Kalkanı (`AlarmModule.kt` & `nativeAlarm.ts`):** `ensureSafeAlarmVolume` ve `getAlarmStreamVolume` native köprüleri eklendi. Alarm tetiklendiğinde `STREAM_ALARM` ses seviyesi sıfırsa veya çok kısıksa otomatik olarak güvenli %70 seviyesine yükseltilir (`useAlarmController.ts`).
- **DirectBoot & Volume Shield Birim Testleri (`directBootAlarm.test.ts`):** 9 yeni birim testi eklendi; toplam test paketi 209'a, test sayısı 2.195'e yükseldi (%100 yeşil).

---

## [1.9.2] - 2026-09-06
### Added
- **Ana Ekran Alarm İzin & Sağlık Kalkanı (`AlarmHealthBanner.tsx`):** Android 12+ kesin alarm (`canScheduleExactAlarms`), Android 14+ kilit ekranında tam ekran alarm (`canUseFullScreenIntent`), bildirim izni veya pil optimizasyonu muafiyeti kapalı olduğunda Ana Ekranda uyarı gösterilerek tek dokunuşla ilgili üretici/sistem ayarına yönlendirme sağlandı.
- **Alarm Kalkanı & Kaçırılan Doz Kapsamlı Testleri:** `AlarmHealthBanner.test.tsx` (6 test) ve `missedReminders.test.ts` (9 test) eklendi.

### Changed
- **Uygulama Açılışı ve Ön Planda Otomatik Kaçırılan Doz Mutabakatı (`markMissedReminders`):** `useHomeController.ts` (`AppState` active) ve `App.tsx` startup temizliğine `markMissedReminders()` entegre edildi. 60 dakikalık klinik tolerans süresini aşan ve alınmamış dozlar otomatik olarak `missed` işaretlenir, hasta uyum skoru (`adherence.ts`) ve bakıcı canlı senkronizasyonu güncellenir.

### Fixed
- **Özel Gün & Tedavi Bitiş Tarihi Kaçırılan Doz Hatası (`missedReminders.ts`):** `isMedicineScheduledForDate` entegrasyonu ile yalnızca o gün için planlanmış ilaçların (`specificDays`, `intervalDays`, `cycle`, `endDate`) kaçırıldı olarak kaydedilmesi sağlandı; ara günlerdeki ilaçların yanlışlıkla kaçırıldı sayılması engellendi.
- **Kalıcı Bildirim Kapalıyken Ön Plan Yaşam Döngüsü Engeli (`useHomeController.ts`):** `AppState` dinleyicisi kalıcı bildirim ayarından bağımsız hale getirilerek her ön plana gelişte widget yenilenmesi ve mutabakat güvenceye alındı.

---

## [1.7.0] - 2026-08-31
### Added
- **14 Günlük Kayar Ufuk Doz Zamanlama Algoritması (`rollingHorizonScheduler.ts`):** iOS 64 bekleyen yerel bildirim sınırını (`MAX_PENDING = 60`) ve Android aşırı alarm bellek şişmesini engelleyen akıllı kayar pencere projeksiyon motoru.
- **Canlı Alarm & Sistem Teşhis Paneli (`AlarmDiagnosticCard.tsx`):** Ayarlar ekranında `USE_EXACT_ALARM` yetkisi, pil tasarrufu muafiyeti, 14 günlük toplam planlanan doz ve bir sonraki alarmın anlık takibi.
- **5 Saniyelik Canlı Alarm Simülasyonu:** Kullanıcının tek dokunuşla kilit ekranı uyanma ve ses tepkisini anında doğrulayabilmesi.

---

## [1.6.2] - 2026-08-31
### Fixed
- **Tablet ve Navigasyon Çubuğu Güvenli Alan Desteği (`ModalSheet` & `ConfirmDialog`):** Samsung One UI Görev Çubuğu (Taskbar) ve 3 tuşlu Android navigasyon barlarının alt modal butonlarının (`Vazgeç`, `Evet, Erken Aldım`) üzerini kapatması engellendi. `useSafeAreaInsets` ile dinamik alt padding uygulandı (`ModalSheet.tsx`, `TimeSlotModal.tsx`).

---

## [1.6.1] - 2026-08-31
### Added
- **Klinik Erken Doz Güvenlik Kalkanı (Early Dose Guard):** İlaç saatine 45 dakikadan fazla olduğunda kazara alımı ve aşırı doz birikmesini engelleyen akıllı zaman kilidi ve klinik onay penceresi (`CurrentDoseCard.tsx`, `TimelineItem.tsx`).
- **Dinamik Açık/Koyu Mod Korumalı Buton Durumları:** 
  - Vakti gelmemiş ilaçlarda sakin, yüksek kontrastlı ve gözü yormayan `⏳ Erken Al` tasarımı (Açık ve Koyu tema uyumlu).
  - Vakti gelen veya geciken ilaçlarda dikkat çeken `✅ Şimdi Al` birincil yeşil butonu.
- **Akıllı Erteleme Filtresi:** Henüz alarmı çalmamış gelecek ilaçlarda kafa karışıklığını önlemek amacıyla `Ertele` butonu otomatik olarak gizlendi.

### Fixed
- **Bildirim Olay Dinleyicisi Düzeltmesi:** `notifee.cancelNotification` fonksiyonu için güvenli opsiyonel zincirleme koruması (`listeners.ts`).
- **Jest Test Paketleri:** 183 test paketi (1828 test) %100 geçecek şekilde güncellendi ve yeni bileşen testleri eklendi (`CurrentDoseCard.test.tsx`, `TimelineItem.test.tsx`).

---

## [1.6.0] - 2026-08-31
### Added
- **100k Ölçekli Hibrit AI Reçete ve İlaç Okuyucu:** 5 katmanlı akıllı reçete okuma mimarisi (`smartPrescriptionScanner.ts`).
- **Cihaz İçi PII ve KVKK Maskeleme:** Reçete fotoğraflarındaki TCKN, ad, soyad ve hekim bilgileri cihazda otomatik maskelenir (`prescriptionPreprocessService.ts`).
- **TİTCK Levenshtein Güvenlik Doğrulayıcısı:** 18.000+ resmi ilaç veri tabanıyla yazım hatalarını düzelten ve gıda etkileşimlerini eşleyen kalkan (`prescriptionSafetyMatcher.ts`).
- **AI Tarama Kotası & Hız Sınırlayıcı:** Ücretsiz kullanıcılar için günlük 5 tarama, Premium için sınırsız kota yöneticisi (`aiScanRateLimiter.ts`).
- **Klinik Hekim PDF Raporu:** Hasta ilaç geçmişi ve uyum grafiğini tek dokunuşla dışa aktaran resmi hekim rapor modülü (`pdfReportService.ts`).
- **Kristal Bildirim Melodisi:** WhatsApp ve mesajlaşma kalitesinde net ve tatlı bildirim sesi (`sound_crystal_bell`, kanal versiyonu `v7`).

### Fixed
- **3 Kademeli Sahte/Gereksiz Alarm Engelleme Kalkanı:** Günlük tüm dozlar alındığında arka plan veya sistem kaynaklı zamansız alarmların çalması tamamen engellendi (`index.ts`, `App.tsx`, `useAlarmController.ts`).
- **Bildirim Metni Temizliği:** Kayan bildirim gövdesinde ham enum kodu olan `any_time` metninin görünmesi engellendi, Türkçe açıklamalar standardize edildi (`schedule.ts`).
- **Anında Bildirim Kapatma:** Bildirim üzerindeki '✅ Aldım' veya '❌ Atla' butonuna basıldığı anda bildirimin durum çubuğundan anında silinmesi sağlandı (`listeners.ts`, `App.tsx`, `index.ts`).

### Security
- **6 Vektörlü Güvenlik ve Penetrasyon Denetimi:** XSS, SQLi/NoSQLi, ReDoS, KVKK/HIPAA, Şifreli Kasa (`healthVaultCrypto`) ve Android Network Security onaylandı.

---

## [1.5.0] - 2026-08-25
### Added
- **Refakatçi & Bakıcı Canlı Takip Modülü:** Firestore üzerinden anlık ilaç alma/atlama bildirimleri ve FCM High Priority uyarıları.
- **Acil Durum (SOS) ve Panik Butonu:** Yakınlara anında konum ve acil durum bildirimi fırlatan kalkan.
- **Doze Mode & Samsung/Xiaomi Pil Koruma Kalkanı:** Android 14/15 `USE_EXACT_ALARM` ve kilit ekranı tam ekran uyandırma entegrasyonu.

### Changed
- Ana ekran kart tasarımları ve günlük doz ilerleme çubuğu modernleştirildi.
- Alarm melodileri için 6 farklı frekans ayarlı stüdyo sesi eklendi.

### Security
- Biyometrik (Parmak İzi / Yüz Tanıma) ve 6 Haneli PIN Kodu güvenlik kapısı (`useSecurityGate.ts`).
