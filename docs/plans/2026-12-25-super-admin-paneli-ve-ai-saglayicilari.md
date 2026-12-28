# Süper admin paneli ve değiştirilebilir yapay zekâ sağlayıcısı

> **2026-12-28:** Gemini kaldırıldı; tek sağlayıcı `aiProvider.js` içinde ([kayıt](../archive/v2.5.1_2026-12-28_22-15_yapay-zeka-saglayicisi-degisti.md)). Aşağıdaki Gemini satırları o günkü durumu anlatır.

**Tarih:** 2026-12-25 · **Durum:** Plan, onay bekliyor; kod yazılmadı

## Hedef
1. Yapay zekâ anahtarını ve modelini uygulama güncellemeden, bir web panelinden değiştirmek.
2. Gemini dışındaki sağlayıcıları kullanabilmek (ilk aday Tencent Hunyuan, yeni adıyla Hy).
3. Panelde kullanıcı, premium ve kullanım sayılarını görmek.

## Bugünkü durum
- Uygulamanın bütün yapay zekâ çağrıları sunucudaki `geminiGenerate`'ten geçiyor. `geminiSearch` de yayında ama bugünkü uygulama çağırmıyor; model ve anahtar yayın anında sabit. Mobil uygulama yalnız düz metin yanıt bekliyor, yani **sağlayıcı değişikliği yeni APK istemez**.
- Dört özellik var: ilaç bilgisi ve etkileşim analizi (metin), tekli ve toplu kutu tanıma (**fotoğraf şart**).
- Depoda admin rolü, web paketi ve Hosting ayarı yok.
- **Premium sayısı bugün 0 çıkar:** satın alma bağlı değil, abonelik kaydını yazan kod yok.
- `users` belgeleri kayıtta oluşmuyor; doğru kullanıcı sayısı Firebase Auth'ta. Misafirler yalnız telefonda yaşıyor, sayılamaz.
- Uygulamada yapay zekâ için ayrı rıza ekranı bulunamadı; aydınlatma taslağı olacağını söylüyor.

## Sağlayıcı
**Düzeltme (2026-12-25):** sahibi `yuanyuaicloud.cn` (元语 AI) servisini kastetti, Tencent'i değil. Bu bir **aracı** servis: DeepSeek, GLM, Kimi, MiniMax, GPT ve Grok modellerini tek anahtarla satıyor. Adres `https://yuanyuaicloud.cn/v1`, OpenAI uyumlu.
- "Yuanyu Pass" grubunda herkese açık listede 31 model var. OpenCode'daki 21 modelden 19'u kısa metin isteğine yanıt verdi; `gpt-6.1-terra` iki denemede sunucu hatası, `kimik03` "bu grupta kanal yok" döndü. Fotoğraf ve Türkçe ilaç yanıtı denenmedi.
- **Hasta verisi için önerilmiyor:** sitenin ayarlarında gizlilik politikası ve kullanıcı sözleşmesi kapalı; bazı gruplar hesap havuzu (号池) diye tanıtılıyor; verinin hangi şirkete gittiği görülemiyor. Pass aboneliğinin bir uygulamanın son kullanıcılarına hizmet vermeye izin verip vermediği bilinmiyor.
- Kullanım yeri: kişisel veri içermeyen karşılaştırma (4. aşama). Gerçek kullanıcı için modelin **kendi üreticisinden** ya da sözleşme imzalayan bir bulut sağlayıcısından anahtar alınmalı. Aşağıdaki Tencent bilgisi böyle bir seçenek olarak duruyor.

### Ön karşılaştırma (2026-12-25)
Uygulamanın kendi istemleri, çizilmiş uydurma kutu görselleri ve gerçek ilaç adlarıyla kişisel veri içermeyen sorular. İstekler OpenCode üzerinden gitti; sunucudaki koşulla birebir aynı değil.
- **Fotoğraf:** `deepseek-v4.1-flash`, `kimi-k3` ve `kimi-k3.1-pro` dokuz denemenin dokuzunda adı ve dozu doğru okudu. `glm-5.3` ve `glm503` görsel okuyamıyor.
- **Ad düzeltme riski:** `gpt-6.2-sol` ve `gpt-6-sol`, bulanık fotoğraftaki uydurma "Digozin" adını üç denemenin üçünde gerçek "Digoxin"e çevirdi. Dozları doğru okudular. Fotoğraf için kullanılmamalı.
- **Türkçe ilaç metni** (adı gizli yanıtlar, üç yapay zekâ hakemi, 30 üzerinden; model başına tek örnek): `gpt-6.2-sol` 23,4; `gpt-6-sol` 22,5; `glm-5.3-flash` 19,5; `glm-5.4` 18,5; `deepseek-v4.1-flash` 16,3; `kimi-k3` 14,5; `minimax-m3.1-flash` 14,3; `kimi-k3.1-pro` 11 (bir yanıtı yok).
- Yanıt gelen bütün modeller uydurma ilaç için `found: false` döndü.
- **Öneri:** fotoğraf `deepseek-v4.1-flash`, metin `gpt-6.2-sol`. Gerçek kutu fotoğrafı ve eczacı kontrolü olmadan kesinleşmez. Gemini karşılaştırılamadı (yerel anahtar yetki hatası veriyor).
- **Uygulama açığı:** model fotoğrafı göremeyip örnek JSON yazarsa `recognizeMedicineBoxPhotoAI` bu örneği okunmuş ilaç sanabilir (`glm503` yanıtında görüldü). İstemdeki "Parol" örneği kaldırılmalı, okunamadı durumu ayrı alanla istenmeli.

### Tencent TokenHub (seçenek)

| | `gemini-3.5-flash-lite` | `hy4-flash` | `hy4` |
|---|---|---|---|
| Girdi / çıktı (1M token, USD) | 0,30 / 2,50 | 0,07 / 0,281 | 0,834 / 2,501 |
| Fotoğraf | Var | Var | Var |

- OpenAI biçimiyle uyumlu; fotoğraf base64 gönderilebiliyor ([resim belgesi](https://www.tencentcloud.com/document/product/1300/85589), [modeller](https://www.tencentcloud.com/document/product/1300/78934), [fiyat](https://www.tencentcloud.com/document/product/1300/78937)).
- Aynı anahtarla DeepSeek, GLM, Kimi ve MiniMax modelleri de çağrılabiliyor ([liste](https://www.tencentcloud.com/document/product/1300/80632)).
- Adresler: Singapur (işlem **dünya geneline** dağılabilir), Silikon Vadisi (yalnız ABD), Guangzhou (Çin) ([belge](https://www.tencentcloud.com/document/product/1300/78941)). Öneri: **Silikon Vadisi**.
- Tencent veriyi eğitimde kullanmadığını yazıyor ([SSS](https://www.tencentcloud.com/document/product/1300/78950)). İçerik 30 güne kadar saklanıyor; "Zero Data Retention" açılırsa saklanmıyor ([veri işleme metni](https://www.tencentcloud.com/document/product/1300/78953)).
- Düşünme varsayılan olarak en yüksekte; `reasoning_effort: "no_think"` ile kapatılıyor ([belge](https://www.tencentcloud.com/document/product/1300/80637)). Kapatılmazsa yanıt 4096 token sınırında kesilebilir.
- **Doğrulanmadı:** Türkiye'den hesap açma koşulu, Türkçe ilaç yanıtlarının kalitesi, kutu fotoğrafındaki başarı.

## Mimari

### Panelin yeri
**Seçilen: ayrı web sitesi** (`admin/`, Vite + React, Firebase Hosting'de ayrı site).

| Seçenek | Karar |
|---|---|
| Ayrı web paneli | Seçildi: APK'ya ve Firestore kurallarına dokunmaz |
| Uygulama içinde gizli ekran | Elendi: admin kodu herkesin APK'sına girer, her değişiklik mağaza sürümü ister |
| Hazır araç (Retool vb.) | Elendi: servis hesabı anahtarını üçüncü tarafa vermek gerekir |

### Giriş ve yetki
- Firebase Auth ile Google girişi + `admin: true` özel yetkisi (claim). Yetki yalnız sunucu betiğiyle verilir ve alınır; alınırken oturumlar da iptal edilir.
- Her admin işlevi yetkiyi Auth'tan **canlı** okur; yalnız giriş jetonuna bakılırsa alınan yetki 1 saate kadar geçerli kalır. Panel Firestore'u doğrudan okumaz.
- Anahtar ve model değişikliği son 10 dakikada yapılmış giriş ister (`auth_time`).
- App Check yalnız admin işlevlerinde zorunlu (web için reCAPTCHA Enterprise); mobil işlevlerde bugünkü izleme modu kalır.
- Denetim kaydı (`adminAudit`) değişiklikten **önce** yazılır, yazılamazsa işlem durur: kim, ne zaman, eski/yeni ayar. Anahtar asla yazılmaz.
- Ek TOTP istenirse Firebase Auth'un Identity Platform'a yükseltilmesi gerekir; ilk sürümde Google hesabının kendi iki adımlı doğrulaması yeterli.

### Anahtar
- Panel → sunucu işlevi → **Secret Manager**'da yeni sürüm. Firestore'a düz yazılmaz (`config/ai` sızıntısı tekrarlanmasın), panele geri dönmez; yalnız son 4 karakter görünür.
- Her sağlayıcının **ayrı** sırrı olur; böylece birinin anahtarı diğerinin adresine gidemez.
- Gemini anahtarı bugünkü gibi `defineSecret` ile kalır. Panelden girilenlerde bu kullanılamaz: değer değişince yeniden yayın istiyor ([belge](https://firebase.google.com/docs/functions/config-env)). Bunlar çalışma anında okunur, bellekte sürüm numarasıyla tutulur; numara değişince yeniden okunur.
- Ayar belgesinde **sürüm numarası** durur. `latest` geç güncellenebiliyor, numarayla okuma hemen tutarlı ([belge](https://docs.cloud.google.com/secret-manager/docs/access-secret-version)).
- Üç ayrı servis hesabı: yapay zekâ (yalnız okur), anahtar kaydeden (yalnız yeni sürüm ekler), istatistik (sırlara erişemez).

### Sağlayıcı katmanı (`server/functions/ai/`)
- İki bağdaştırıcı: bugünkü `gemini` ve `openaiUyumlu`. Tencent, DeepSeek, Qwen, MiniMax, OpenAI ikincisinden geçer.
- Sağlayıcı adresleri **kodda sabit liste**. Panelden serbest adres girilmez; yoksa ele geçen panel hasta verisini istediği yere yönlendirebilir.
- **Model de kodda sınanmış listeden seçilir.** Her modelin düşünme ayarı farklı (`hy4-flash` `no_think`, DeepSeek `none` istiyor; MiniMax-M4'te kapatılamıyor). Listeye model eklemek küçük bir sunucu yayını ister, APK istemez.
- Yalnız son yanıt alınır, düşünme metni atılır; yanıt kesilmişse hata sayılır. Sağlayıcı süresi 45 sn, işlev süresi 90 sn (bugün ikisi de 60 sn, düzgün hata dönmeyebilir). Hata günlüğüne yalnız durum kodu yazılır.
- Yönlendirme iki satır: metin → sağlayıcı/model, fotoğraf → sağlayıcı/model. Eski APK görev adı göndermediği için daha ince ayrım yapılamaz.
- Sıra: **kaydet → dene (örnek metin ve örnek kutu fotoğrafı) → etkinleştir**. Yalnız denenmiş ayarın aynısı etkinleştirilebilir; önceki ayara tek tıkla dönülür.
- Ayar yoksa bugünkü Gemini çalışır. Hata olunca **sessizce başka sağlayıcıya geçilmez**: veri, kullanıcının bilmediği bir şirkete gitmiş olurdu. Yedek açıkça seçilir.
- Korunacaklar: `geminiGenerate` adı, istek/yanıt biçimi, kişi başı 60 kota, 4096 token. Ek: bütün uygulama için günlük tavan; metin ve fotoğraf ayrı sayılır, dolunca kişisel kotadan farklı bir hata döner.

### İstatistikler
Her gece çalışan bir işlev özet belge yazar; panel yalnız bunu okur, "şimdi yenile" düğmesi olur. **Yalnız toplu sayılar**; ad, e-posta, ilaç, doz gösterilmez.

| Kart | Kaynak | Not |
|---|---|---|
| Toplam kullanıcı, yeni kayıt (gün/hafta/ay) | Firebase Auth | Misafirler ve admin hesapları hariç |
| Aktif kullanıcı (1/7/30 gün) | Auth son oturum yenileme | Yaklaşık |
| Premium | Abonelik kayıtları | Satın alma bağlanana kadar "henüz bağlı değil" yazar, 0 göstermez |
| Aktif bakıcı ilişkisi | Firestore sayımı | |
| SOS sayısı | SOS tetikleyicisinde günlük sayaç | Yeni dizin istemez, geçmişi yok |
| Yapay zekâ çağrısı, hata, token, tahmini maliyet | Yeni günlük sayaç | Geçmişi yok, kurulduğu gün başlar |
| Sürüm dağılımı | Yok | Uygulama güncellemesi ister, sonraya |

## Kişisel veri
İlaç listesi ve kutu fotoğrafı sağlık verisi sayılmalı. Hukuki görüş değildir; yayından önce danışılmalı.
- KVKK'da güvenli ülke listesi yayımlanmamış görünüyor (ikincil kaynak). Yurt dışı aktarımda öne çıkan yol, sağlayıcıyla **standart sözleşme** ve 5 iş günü içinde bildirim. Tencent'in bunu imzalayıp imzalamayacağı bilinmiyor.
- Aynı açık bugün Google için de var.
- Gerçek kullanıcı verisi yeni sağlayıcıya gitmeden: aydınlatma metni, gizlilik politikası, Play veri güvenliği formu güncellenir, uygulamaya yapay zekâ rızası eklenir. Rıza sunucuda sürümlü kaydedilir, geri alınabilir; sunucu istekteki bayrağa değil bu kayda bakar.
- Yeni sağlayıcıyı gerçek kullanıcılara açan son kilit panelde değil **kodda** durur. Böylece ele geçirilen panel sağlık verisini başka şirkete yönlendiremez.
- Uygulamadaki "Gemini 3.6 Flash" rozeti yanlış; "Yapay zekâ" olmalı.

## Aşamalar
Her aşama ayrı commit ve test; canlıya yayın her seferinde ayrı onay.

- [ ] **0. Ön koşul:** hazır Gemini düzeltmesini yayınla; canlı ve depo aynı noktaya gelsin.
- [x] **1. İstatistik paneli (yazıldı, yayınlanmadı):** admin yetkisi, gece özeti, `admin/` sitesi, giriş ve kartlar, sunucu işlevlerinin testleri CI'a girer (bugün girmiyor). Yapay zekâya dokunmaz, en düşük risk.
- [ ] **2. Sağlayıcı katmanı:** Gemini davranışı değişmeden bağdaştırıcıya taşınır, `openaiUyumlu` eklenir. Kaynak metnini okuyan `secretsHandling.test.ts` ve `gemini.test.js` buna göre güncellenir. `geminiSearch` aynı katmana ve sınırlara bağlanır.
- [ ] **3. Yapay zekâ ayarları:** anahtar girme, deneme, etkinleştirme, geri alma, denetim kaydı, günlük tavan.
- [ ] **4. Karşılaştırma:** kişisel veri içermeyen örneklerle Gemini ve `hy4-flash` yan yana denenir (Türkçe, JSON, kutu fotoğrafı, süre, maliyet).
- [ ] **5. Uygulama:** rıza ekranı, rozet ve metinler, yeni APK.
- [ ] **6. Geçiş:** hukuki kontrol tamamsa yeni sağlayıcı etkinleştirilir. Rızası olmayanlar ve eski APK'lar Gemini'de kalır; yani Gemini'nin de bakımı sürer.

Ayrı iş: Google Play satın alması. O bağlanmadan premium sayısı anlam kazanmaz.

## Sahibinin yapacakları
Tencent Cloud hesabı ve ödeme, Zero Data Retention'ı açma, API anahtarını panele girme, hukuki danışma. Anahtar sohbete yazılmamalı.

## Kararlar
1. ~~"yuanyua" Tencent Hunyuan mı?~~ Hayır, `yuanyuaicloud.cn`. Gerçek kullanıcı için hangi sağlayıcıdan doğrudan anahtar alınacak?
2. ~~İlk aşama?~~ İstatistik paneli seçildi.
3. Panelden elle premium verilebilsin mi? (Öneri: ilk sürümde hayır.)
