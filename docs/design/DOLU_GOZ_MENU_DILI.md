# "Dolu Göz" — ortak menü dili

Tüm menülerin (alt çubuk, ayar listesi, seçim ve eylem sheet'i, sekme, çip, onay penceresi)
uyduğu kurallar. Kaynak: `mobile/src/theme/menu.ts`. Adı ilaç kutusundan gelir: **seçtiğin gözde
hap vardır**, diğer gözler boştur.

## 1. Beş kural

1. **Seçili = dolu göz.** Vurgu renginde dolu yuvarlak, içinde tik (öğenin ikonu varsa ikon),
   etiket kalın, kap `primaryLight`. Seçili değilse boş halka. Başka bir "seçili" çizimi yoktur:
   kenarlık kalınlaşması, "SEÇİLİ" rozeti, sağda onay ikonu, renkli kart kullanılmaz.
2. **Yuvarlak = durum, köşeli = eylem.** Göz, çip, segment yuvarlak; düğme, Ekle kutusu, başlık
   düğmesi 12dp köşeli. Bir düğme asla seçili görünmez. İkonlu ızgara seçeneği (ilaç formu) grup
   yarıçapını (20) alır ve içinde göz taşır.
3. **Tek ton ikon.** Satır ikonu çıplak, 24dp, `textSecondary`. Renkli ikon kutusu yok.
4. **Kırmızı yalnız yıkıcı ya da acil.** Menüdeki yıkıcı satır ayrı blokta, en sonda, dolgusuz.
   Dolgulu kırmızı yalnız son onay düğmesinde; ona götüren düğme çerçevelidir (`dangerOutline`). Doz atlama ve SOS tedaviyi/acil durumu
   ilgilendirdiği için kırmızı kalır.
5. **İkinci satır şimdiki değeri söyler.** Ayar satırının altında ne işe yaradığı değil, şu an
   nasıl olduğu yazar ("5 dk, en çok 3 kez"). Açıklama gerekiyorsa sheet'in içinde durur.

Yazı: cümle düzeni ("Alarm melodisi"). BÜYÜK HARF başlık, menüde emoji, slogan yok. En küçük yazı
14sp (alt çubuk etiketi ve sayı rozeti 12sp). `&` yerine "ve". "Kolay Mod" bir özellik adıdır, büyük yazılır.

## 2. Bileşenler

| İhtiyaç | Bileşen |
|---|---|
| Ana gezinme | `components/navigation/BottomTabBar` |
| Ekran başlığı, geri | `common/ScreenHeader` (kök sekmede geri yok) |
| Navigatörün çizdiği başlık | `navigation/StackHeader` (`App.tsx` `screenOptions.header`) |
| Başlıkta ikon eylemi | `common/HeaderIconButton` (`badge`, `tone="danger"`) |
| Ayar satırı / grubu | `settings/SettingRow`, `settings/SettingsSection` |
| Anahtarlı satır | `common/ToggleRow` ya da `SettingRow rightElement={<Switch .../>}` |
| Birini seç (3+ seçenek) | `common/OptionSheet` → satırları `common/OptionRow` |
| Listede çoklu seçim | `common/OptionRow multiple` |
| Aynı ekranda 2–4 görünüm | `common/SegmentTabs` |
| Filtre, dönem, kısa değer, gün | `common/Chip` (tek seçimde `role="radio"`, çokluda `role="checkbox"`; `labelInEye` yalnız haftanın günlerinde) |
| Öğe eylem menüsü | `common/ActionSheetMenu` |
| Onay | `common/ConfirmDialog` (yıkıcıda `destructive`) |
| Bilgi/hata penceresi | `useAlert()` → `common/CustomAlert` |
| Özel içerikli geçici pencere | `common/ModalSheet` |
| Düğme | `common/ClinicalButton` (`primary`, `secondary`, `danger`) |
| Göz tek başına | `common/SelectionEye` |

## 3. Seçim davranışı

- Seçim dokununca **uygulanır**; ayrı "Kaydet" yoktur.
- Tek dokunuşluk seçimler (tema, dil, sıralama): sheet seçince kapanır.
- Dinlenerek/karşılaştırılarak seçilenler (melodi, ses, TTS): `closeOnSelect={false}`, "Tamam" ile
  kapanır; kapanışta ses durdurulur.
- Satır içinde açılan çekmece kullanılmaz. Tek istisna ilaç formundaki "Gelişmiş seçenekler".
- Dönem/filtre seçici çiptir; aynı ekranda iki segment üst üste konmaz.

- Sheet'te arka plana dokunmak kapatır. Geri alınamaz işlemde (hesap silme) `dismissOnBackdrop={false}`.
- Dokununca iş biten seçenek seçim değil eylemdir: dozu erteleme süreleri çip değil düğmedir.
- Klavye payını yalnız `ModalSheet` verir; içindeki form ayrıca boşluk eklemez.
- Kabuğu bilerek ayrı olanlar: `EmergencySosModal`, `MedicalIdModal`, `BatchMedicineImportModal`,
  `AddPrescriptionModal` (yanlışlıkla kapanınca veri ya da acil işlem kaybolmasın) ve tam ekran alarm.

## 4. Ölçüler (`MENU`)

Yarıçap: eylem 12, grup 20, sheet 24. Satır: liste 64, sheet 56, dokunma en az 48.
Göz: çip 20, satır 24, gün 36, sekme 56×32.

## 5. Renkler (`getMenuColors(colors)`)

`eyeFill`/`onEye` (göz), `eyeRing` (boş halka), `selectedSurface` (seçili zemin), `tray` (segment
yatağı), `groupSurface`, `hairline` (grup kenarı, ayırıcı), `outline` (ikincil düğme, boş çip),
`headerAction`, `label`, `secondaryText`, `icon`, `danger`. Sabit hex yazılmaz.

Seçili zemin için `primaryContainer` kullanılmaz: vurgu paletinden türemez, her palette teal kalır.
Anahtar renkleri tek yerden gelir (`getSwitchColors`): kapalıyken topuz `eyeRing`, ray `tray`
(beyaz topuz beyaz kartta kayboluyordu). İlaç formundaki saat çipleri ilaç renginden bağımsızdır; ilaç
kartındaki renk şeridi ve saat çerçevesi ise ilacı tanıtır.
`menuContrast.test.ts` altı palet × iki temada bu renklerin kontrastını denetler.

## 6. Erişilebilirlik

- Rol ve durum zorunlu: sekme `tab` + `selected`; tek seçim `radio` + `checked` (grup
  `radiogroup`); çoklu `checkbox` + `checked`; anahtar `switch` + `checked`; filtre çipi `button` +
  `selected`; bölüm başlığı `header`.
- Durum renge bırakılmaz: dolu/boş biçim, tik, kalın yazı; anahtarda "Açık/Kapalı".
- Duraklatılmış öğe soluklaşmaz: kart ve yazı tam opak, yalnız renk şeridi ve avatar 0,65; ad
  `textSecondary`, durum "Duraklatıldı" etiketiyle.
- Tekrarlanan ikon düğmesi (⋮) öğenin adını söyler: "Aspirin seçenekleri". Etiket görünen yazıyı içerir.
- Büyük yazı (≥1,3) ve Kolay Mod'da satır uzar, metin sarar; sabit yükseklik verilmez.
- Zemini duruma göre var/yok olan yuvarlak `View`'a `collapsable={false}` ver; yoksa Android'de köşesi
  kaybolur (lessons #15).
