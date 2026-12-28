> # ⚠️ TASLAK — HUKUKİ İNCELEME BEKLİYOR
>
> Bu metin uygulamanın v2.5.1 kodu ile karşılaştırılarak yazıldı; avukat incelemesinden geçmedi ve yayınlanmadı.
> `⚖️ H1`–`⚖️ H8` işaretli cümleleri hukukçu onaylamalıdır. `[KÖŞELİ PARANTEZ]` içindeki alanlar doldurulmalıdır.
> Yayından önce bu kutu ve bütün `⚖️` işaretleri silinir.
> Her cümlenin kod kanıtı ve işaretlerin açıklaması: [GIZLILIK_METNI_KOD_KANITI.md](../legal/GIZLILIK_METNI_KOD_KANITI.md)

# 🛡️ GİZLİLİK POLİTİKASI (PRIVACY POLICY)

**Yürürlük tarihi:** [YAYIN TARİHİ]  
**Taslak tarihi:** 27 Aralık 2026 (uygulama sürümü 2.5.1)  
**Uygulama Adı:** İlaç Hatırlatıcı & Takip (Pill Reminder & Medication Tracker)  
**Veri Sorumlusu:** [ŞİRKET UNVANI] `⚖️ H1`  
**İletişim:** destek@ilachatirlatici.app `⚖️ H1`

---

## 1. Kısa özet

* Hesap açmadan (misafir olarak) kullanırsanız ilaç listeniz ve doz geçmişiniz telefonunuzda durur.
* Hesapla giriş yapıp **bulut eşitlemesine izin verirseniz** bu kayıtlar Google Firebase'deki sunucularımıza da kopyalanır. Böylece başka bir telefonda da görünürler. İzin vermezseniz ilaç ve doz kayıtlarınız telefonunuzda kalır.
* Bakıcı ekler ve eşitlemeye izin verirseniz, gösterdiğiniz bilgileri o kişi de görür.
* Yapay zekâ ile okutulan ilaç fotoğrafı, **ayrıca izin verirseniz** yurt dışındaki bir aracı yapay zekâ hizmetine (yuanyuaicloud.cn) gönderilir.
* Uygulama, ilaç ve doz kayıtlarınızı ayrıca şifrelemez.

Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK), Avrupa Birliği Genel Veri Koruma Tüzüğü (GDPR) ve Google Play'in istediği bilgileri vermek için hazırlanmıştır. `⚖️ H2` İşlemenin hukuki sebepleri, KVKK Aydınlatma Metni'nde yazar.

---

## 2. Hangi verileri işliyoruz ve nerede duruyor?

| Veri | Ne için | Nerede durur |
|---|---|---|
| İlaç adı, dozu, saatleri, kullanım talimatı, stok miktarı | Alarm kurmak, stok uyarısı vermek | Telefonunuz; eşitlemeye izin verdiyseniz Firebase de |
| Doz kayıtları (alındı, atlandı, kaçırıldı) ve atlama nedeni | Doz geçmişi ve uyum takibi | Telefonunuz; eşitlemeye izin verdiyseniz Firebase de |
| Reçete kayıtları | Reçete yenileme takibi | Yalnız telefonunuz |
| Tansiyon, kan şekeri, nabız ve belirti notları | Sağlık günlüğü ve PDF raporu | Yalnız telefonunuz |
| Tıbbi kimlik kartı (doğum tarihi, kan grubu, alerjiler, kronik hastalıklar, acil durumda aranacak kişiler) | Acil durumda göstermeniz için | Yalnız telefonunuz |
| Ad, e-posta adresi, yazarsanız telefon numarası | Hesap, bakıcı bağlantısı, SOS çağrısı | Telefonunuz; hesapla giriş yaptıysanız Firebase de |
| Uygulama ayarları | Birden fazla cihazda aynı ayarlar | Telefonunuz; eşitlemeye izin verdiyseniz Firebase de |
| Saat dilimi, bildirim kimliği | Bildirimleri doğru saatte ve doğru telefona göndermek | Telefonunuz; hesapla giriş yaptıysanız Firebase de |
| Uygulama kilidi PIN'inin özeti | Uygulama kilidi | Yalnız telefonunuz (Android'in güvenli deposu) |

---

## 3. Verileriniz kimlere gider?

| Kime | Ne gider | Ne zaman |
|---|---|---|
| **Google Firebase** (hesap, veri tabanı, sunucu işlevleri, bildirim) | Hesap bilgileriniz; eşitlemeye izin verdiyseniz 2. bölümde "Firebase" yazan sağlık kayıtları ve ayarlar da | Hesapla giriş yaptığınızda |
| **yuanyuaicloud.cn** (yurt dışında aracı yapay zekâ hizmeti) | İlaç kutusunun fotoğrafı | Fotoğraftan ilaç okuttuğunuzda |
| **yuanyuaicloud.cn** (yurt dışında aracı yapay zekâ hizmeti) | Kullandığınız ilaçların adı, dozu, talimatı ve günde kaç kez alındığı | Etkileşim ekranında yapay zekâ sekmesini açtığınızda |
| **Eklediğiniz bakıcı** | 6. bölümde yazan bilgiler | Bakıcı bağlantısı açık olduğu sürece |
| **RxNav** (ABD Ulusal Tıp Kütüphanesi) | İlaç adları veya etken madde adları | Etkileşim ekranını açtığınızda ve toplu ilaç eklerken etkileşim kontrolü yapıldığında |
| **TİTCK** (Türkiye İlaç ve Tıbbi Cihaz Kurumu) | İlacın adı | Resmî kullanma talimatı düğmesine bastığınızda. Belge, Google'ın belge görüntüleyicisinde açılabilir |
| **Google Haritalar** | "Nöbetçi eczane" araması ile ilçe ve şehir adı | Eczane aramasını açtığınızda |
| **Firebase Crashlytics ve Google Analytics** | Çökme kayıtları, cihaz modeli, Android sürümü ve genel kullanım bilgisi | Uygulama çalışırken `⚖️ H3` |
| **Expo bildirim hizmeti** | Bakıcıya giden bildirimin metni | Yalnız bakıcının telefonunda Google bildirim kimliği alınamadıysa |

* Yapay zekâ istekleri telefonunuzdan doğrudan değil, bizim sunucumuz üzerinden gider. yuanyuaicloud.cn bir aracıdır, isteği başka bir şirketin modeline iletir; veriyi ne kadar sakladığını ve model eğitiminde kullanıp kullanmadığını doğrulayamadık `⚖️ H4`. Yapay zekâ özellikleri yalnız hesapla giriş yapınca ve siz izin verince çalışır (9. bölüm).
* Sunucumuz fotoğrafı ve yapay zekâya giden metni kaydetmez. Günlük kullanım sınırı için yalnız hesap kimliğinizi, o günkü istek sayısını ve son isteğin zamanını tutar.
* Google'ın bu fotoğraf ve metinleri ne kadar sakladığı ve model eğitiminde kullanıp kullanmadığı: [GOOGLE'DAN YAZILI TEYİT]. `⚖️ H4`
* RxNav ve TİTCK'ya adınız veya hesap bilginiz gönderilmez. Her internet isteğinde olduğu gibi IP adresinizi görürler.
* Bu hizmetlerin bir kısmı verileri Türkiye dışında işler: [ÜLKE / BÖLGE VE AKTARIM DAYANAĞI]. `⚖️ H5`

**Reklam:** Uygulamada Google'ın reklam bileşeni bulunur, ancak bu sürümde hiçbir ekranda reklam gösterilmez. Reklam gösterilmeye başlarsa kişiselleştirilmemiş reklam istenir ve bu metin güncellenir. `⚖️ H3`

---

## 4. Kamera ve fotoğraflar

* **Barkod okurken** kamera görüntüsü telefonda işlenir; ilaç listemizde yalnız barkod numarası aranır.
* **İlaç kutusunu fotoğraftan okuturken** fotoğraf, sunucumuz üzerinden yuanyuaicloud.cn adlı aracı yapay zekâ hizmetine gönderilir. Gelen ad, doz ve form bilgisi ekrana yazılır; kaydetmeden önce kontrol edin.
* Fotoğrafta adınızın veya başka bir kişisel bilginin görünmemesine dikkat edin.
* Fotoğraf dosyası hesabınıza yüklenmez; ilacın görseli olarak telefonunuzda kalır.

---

## 5. Konum

* Konumunuz yalnız **Nöbetçi Eczane** ekranını açtığınızda ve konum izni verdiyseniz alınır.
* Koordinatlar ilçe ve şehir adına çevrilir. Bu çeviriyi telefonunuzun adres hizmeti yapar; çoğu Android telefonda bu hizmeti Google sağlar.
* Uygulama kendi eczane listesini göstermez. Google Haritalar'da ilçeniz için "nöbetçi eczane" araması açar.
* Konumunuzu kaydetmeyiz ve sunucumuza göndermeyiz.
* **SOS çağrısı bu sürümde konumunuzu göndermez.** Bakıcınıza adınız, kayıtlı telefon numaranız, yardım notu ve çağrı saati gider.

---

## 6. Bakıcıyla paylaşım

* Bakıcı, sizin oluşturduğunuz davet koduyla bağlanır. Kod 7 gün geçerlidir. Daveti oluştururken yazdığınız bakıcı e-postası davet kaydında durur.
* Bakıcınız adınızı ve kayıtlı telefon numaranızı görebilir.
* Bakıcının ilaç ve doz bilginizi görmesi, bulut eşitlemesine izin vermenize bağlıdır (9. bölüm).
* İlaç takvimini, doz geçmişini ve doz bildirimlerini görmesine siz izin verirsiniz. Bu üç izin başlangıçta açıktır; bakıcı ekranından kapatabilirsiniz.
* Bakıcıya giden bildirimde adınız ve ilacın adı yazar. Bu bildirim, bakıcının kilit ekranında görünebilir.
* SOS çağrısı, bildirim izni ya da bulut eşitlemesi kapalı olsa da bağlı bütün bakıcılara gider.
* Bakıcı, sizin adınıza bir dozu "alındı" olarak işaretleyebilir.
* Bağlantıyı kaldırdığınızda bakıcı kayıtlarınızı artık göremez.

---

## 7. Verileriniz nasıl korunur?

* **Şifreleme:** İlaç ve doz kayıtlarınız telefonda uygulamanın kendi alanında durur; uygulama bunları ayrıca şifrelemez. Kayıtlar uçtan uca şifreli değildir. Sunucudaki kayıtlara, hizmeti işletirken biz ve barındırma sağlayıcımız Google teknik olarak erişebilir. `⚖️ H6`
* **İletim:** Uygulama internete HTTPS ile bağlanır.
* **Erişim:** Sunucudaki kayıtlarınızı başka kullanıcılardan yalnız bağlı bakıcınız, 6. bölümde yazan ölçüde okuyabilir. Bunu sunucudaki erişim kuralları denetler.
* **Uygulama kilidi (isteğe bağlı):** PIN'in kendisi saklanmaz; geri çevrilemeyen bir özeti Android'in güvenli deposunda durur ve buluta gitmez. Parmak izi ve yüz verinizi uygulama görmez; doğrulamayı telefonunuz yapar.
* **Android yedeği:** Uygulama verileri telefonunuzun otomatik Google yedeğine girmez.

---

## 8. Dışa aktarma, saklama ve silme

**Dışa aktarma**

* Ayarlar'daki **"Yedekle ve aktar"** ile ilaçlarınızı, saatlerinizi, doz kayıtlarınızı ve ayarlarınızı JSON olarak alabilirsiniz. Dosya şifreli değildir; nerede sakladığınıza dikkat edin.
* Reçeteler, sağlık günlüğü ve tıbbi kimlik kartı bu dosyada yoktur.
* PDF raporu telefonunuzda oluşturulur. Raporu ve WhatsApp'a hazırlanan ilaç mesajını yalnız siz gönderirsiniz.

**Saklama**

* Hesabınızdaki kayıtlar, hesabınız açık olduğu sürece saklanır. Doz kayıtları için süre: [SÜRE]. `⚖️ H7`
* Sildiğiniz ilaçlar diğer cihazlarınızda yeniden görünmesin diye teknik bir silme kaydı 90 gün tutulur.

**Silme**

* **Hesabınız varsa:** Ayarlar'daki **"Hesabımı ve verilerimi sil"** ile sunucudaki kayıtlarınız, giriş hesabınız ve telefondaki sağlık kayıtlarınız silinir. Bu işlem geri alınamaz.
* **Uygulamayı kaldırmak veya oturumu kapatmak yalnız telefondaki kayıtları siler.** Sunucudaki kayıtlarınız hesabınızı silene kadar durur.
* **Bulut eşitlemesi kapalıysa** ilaç ve doz kayıtlarınızın güncel hâli yalnız telefonunuzdadır; oturumu kapatmak onları kalıcı olarak siler. Uygulama çıkıştan önce bunu söyler.
* **Yalnız buluttaki kopya:** Bulut eşitlemesi kapalıyken Ayarlar → Gizlilik → **"Buluttaki kopyayı sil"** ile ilaç, saat, doz ve ayar kayıtlarınızı buluttan silebilirsiniz. Hesabınız ve telefondaki kayıtlarınız kalır; hesap bilgisi, bakıcı bağlantısı ve SOS çağrıları silinmez.
* **Misafir kullanıyorsanız:** Oturumu kapattığınızda veya uygulamayı kaldırdığınızda ilaç, doz, reçete, tıbbi kimlik ve sağlık günlüğü kayıtlarınız silinir.
* Dil ve tema gibi tercihler, PIN özeti ve telefon numaranızın cihazdaki kopyası uygulamayı kaldırana kadar telefonda kalabilir.
* Çökme ve kullanım istatistikleri hesap silme düğmesiyle silinmez; Google'ın saklama süresi dolunca silinir. `⚖️ H7`

Bakıcı hesabını silerse, hastaya gönderdiği uzaktan hatırlatmalar da silinir; bakıcının hasta adına işaretlediği doz kayıtları hastanın sağlık kaydı olarak hastada kalır.

---

## 9. Haklarınız ve rızanız

* KVKK m.11'deki haklarınız ve başvuru yolu, KVKK Aydınlatma Metni'nin 7. bölümündedir.
* Uygulama iki ayrı açık rıza ister. `⚖️ H8`
  * **Bulut eşitlemesi:** Hesapla giriş yaptığınızda sorulur. İlaç, saat, doz kaydı ve ayarlarınızın Google Firebase'e kopyalanmasını ve bakıcınıza doz bildirimi gitmesini kapsar.
  * **Yapay zekâ özellikleri:** İlk kez kullanmak istediğinizde sorulur. Fotoğrafın, ilaç listenizin veya ilaç adının yurt dışındaki yuanyuaicloud.cn adlı aracı yapay zekâ hizmetine gitmesini kapsar.
* Yanıtlamadığınız ya da reddettiğiniz konuda veri gönderilmez. Alarmlar ve doz takibi iki yanıttan da etkilenmez.
* İzninizi **Ayarlar → Gizlilik** bölümünden istediğiniz an geri alabilirsiniz. Eşitlemeye izin vermezseniz ya da izninizi geri alırsanız buluttaki eski ilaç ve doz kayıtlarınızın silinip silinmeyeceği size sorulur. Aynı bölümdeki **"Buluttaki kopyayı sil"** ile sonradan da silebilirsiniz. Telefonunuzdaki kayıtlar ve hesabınız kalır. Bakıcınızın daha önce aldığı bildirimler silinmez; başka bir telefonunuzda eşitleme açıksa o telefon kopyayı yeniden oluşturur.
* Kararınız telefonunuzda saklanır ve o telefon için geçerlidir. Birden fazla telefonunuz varsa her birinde ayrıca sorulur ve ayrıca geri alınır.
* Etkileşim kontrolünde ilaç adlarının RxNav'a gitmesi (3. bölüm) bu izinlere bağlı değildir. `⚖️ H5`
* Uygulama 18 yaşından küçükler için tasarlanmamıştır. `⚖️ H8`

---

## 10. English summary `⚖️ H1–H8`

* Without an account, your medicine list and dose history stay on your phone. If you sign in and allow cloud sync, they are also copied to our servers on Google Firebase so that your other devices can show them.
* The app does not add its own encryption to these records, and they are not end-to-end encrypted. The app connects over HTTPS.
* The app asks for two separate consents: cloud sync (when you sign in) and AI features (when you first use them). Nothing is sent for a consent you have not given, alarms and dose tracking work either way, and you can withdraw either one in Settings → Privacy. When you refuse or withdraw cloud sync, the app asks whether to delete the old cloud copy of your medicine and dose records; you can also delete it later in the same section. An SOS call does not depend on these consents.
* If you allow AI features, a photo you take to identify a medicine is sent through our server to yuanyuaicloud.cn, an intermediary AI service outside Turkey. We could not verify how long it keeps the data or whether it is used to train models. If you open the AI interaction analysis, the names, doses, instructions and daily frequency of your medicines are sent too. Our server does not store the photo or the text.
* Medicine names are sent to RxNav (U.S. National Library of Medicine) when interactions are checked, and to TİTCK, the Turkish medicines agency, when you open an official leaflet.
* Caregivers you add can see your name, phone number and the records you allow. An SOS call sends your name, phone number, a note and the time. It does not send your location in this version.
* Your location is read only on the duty pharmacy screen, with your permission, and is turned into a district and city name for a Google Maps search. We do not store it.
* Prescriptions, the health diary and the medical ID card stay on your phone.
* Uninstalling the app does not delete the records on our servers. Use "Delete my account and data" in Settings.

If a caregiver deletes their account, the remote reminders they sent to patients are also deleted; dose records the caregiver marked on a patient's behalf remain with the patient as part of the patient's health record.

---

## 11. İletişim

Gizlilik politikamız veya verilerinizle ilgili sorularınız için bize **destek@ilachatirlatici.app** adresinden ulaşabilirsiniz.
