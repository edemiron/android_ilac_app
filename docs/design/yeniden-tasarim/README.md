# Kutu: uygulamanın yeniden tasarım demosu

**Tarih:** 2026-12-29
**Durum:** Onay bekliyor. Uygulama kodu (`mobile/`) değişmedi.

## Nasıl açılır
`index.html` dosyasına çift tıklayın; kurulum gerekmez. Yazı tipleri Google Fonts'tan geldiği için internet açık olmalı.
Yaptıklarınız tarayıcıda saklanır. Baştan başlamak için sağdaki kumandadan "Dolu örnek" ya da "İlk kurulum" seçin.

## Fikir
Gün, dört gözlü bir ilaç kutusudur: Sabah, Öğle, Akşam, Gece. Doz alınınca gözün kapağı kapanır.
- Takvimde hafta 7 × 4 gözlü kutu, ay ise günlerin küçük kutularıdır.
- Stok, haplarının bir kısmı boşalmış bir blister olarak görünür.
- Renk haplardan ve tek bir vurgu renginden gelir. Kırmızı yalnız kaçan doz, acil durum ve silme içindir.
- Seçim dili [Dolu Göz](../DOLU_GOZ_MENU_DILI.md) kuralıyla aynıdır: seçili olan dolu ve tikli, diğerleri boş halka.

## İçindekiler
31 ekran vardır; hepsine kumandadaki listeden gidilir. 9 ekranda, bugünkü uygulamanın görüntüsü kumandanın altında "Bu ekranın bugünkü hâli" başlığıyla durur.

| Dosya | İçerik |
|---|---|
| `cekirdek.js` | Saat, alarm, doz, stok, geri alma, kilit, seslendirme |
| `veri.js`, `parcalar.js` | Örnek kişiler ve ilaçlar, ortak parçalar |
| `ekran-*.js` | Ekranlar |
| `demo.js` | Telefon çerçevesi ve kumanda |

## Gerçek olmayanlar
Arama, WhatsApp, harita, satın alma, PDF, kamera, barkod okuma, yapay zekâ, bulut ve yakınlara giden bildirimler canlandırmadır.
Alarm sesi, titreme yerine geçen hareket ve sesli okuma tarayıcınındır. İlaçlar, kişiler ve uyum oranları örnektir.
Arayüzün İngilizcesi yazılmadı. KVKK ve kullanım koşulları metinleri taslaktır.

## Eczacı ya da hekim onayı bekleyenler
Aşağıdakiler onaylanmadan uygulamaya geçmemeli.
1. Süreler: 5 dakikada "gecikti", 60 dakikada "kaçtı", vaktinden 45 dakika önce alınca uyarı.
2. "Hayati ilaç" işareti ve bu ilaç atlanınca çıkan uyarı.
3. İlaç etkileşimlerinin önem dereceleri ve cümleleri.
4. "Unutulan dozu kapatmak için kendi kararınızla iki dozu birlikte almayın."
5. Yan etki penceresindeki belirtiler ve 112 yönlendirmesi.
6. Doz atlama nedenleri, özellikle "Kendimi iyi hissediyorum".
7. Kullanma talimatındaki genel cümleler.
8. Günde 3 ve 4 kez alınan ilaçlarda önerilen saatler.

## Ürün kararı bekleyenler
- Hangi özelliklerin Premium olacağı.
- "Kutu" fikrinin ana ekrana aynen mi, adım adım mı taşınacağı.

## Denetim
- Yedi ajan (QA, erişilebilirlik, klinik metin, metin, görsel) 166 bulgu yazdı; çoğu düzeltildi, bir kısmı gerekçesiyle reddedildi. İkinci turda 23 bulgu daha çıktı; biri dışında giderildi.
- 31 ekran açık temada, koyu temada ve koyu tema + Kolay Mod + büyük yazıda ölçüldü: taşma, küçük düğme, adsız düğme, düşük kontrast ve konsol hatası yok.

**Bilinen eksikler:** Dar telefonda büyük yazıyla hafta kutusunun gözü 43 px kalıyor (sütunun tamamı dokunulabilir). 360 × 740 ekranda en büyük yazıyla alarm 6 px taşıyor, kaydırılabiliyor.
**Denenmedi:** Gerçek telefon, TalkBack ve sesin kulakla kontrolü.
