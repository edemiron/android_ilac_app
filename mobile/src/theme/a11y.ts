/**
 * Erişilebilirlik tabanı — asgari yazı boyutu ve dokunma hedefi.
 *
 * Neden bu dosya var (v1.8.3):
 *
 * Denetim (madde 24) ≥16pt yazı ve ≥44dp dokunma hedefi istiyordu (taban
 * sonradan Android kılavuzuna, 48dp'ye çekildi). Kod
 * tabanını ölçtüm ve gerçek durum şu çıktı:
 *
 *   398 dosyada `fontSize:` sayısal literalinin dağılımı
 *      9pt →   3      13pt → 129
 *     10pt →  18      14pt → 133
 *     11pt → 103      16pt → 106
 *     12pt → 162
 *   → **14 puntodan küçük 415 nokta**
 *   → 44dp altında 253 sabit kutu ölçüsü
 *   → 324 `Touchable*`/`Pressable`, bunların yalnızca 35'inde `hitSlop`
 *   → 1001 ham `<Text>`, 2 `<ThemedText>` (yani tasarım sistemi fiilen
 *      benimsenmemiş; `tokens.ts` de "sadece yeni kodda kullanılır" diyor)
 *
 * Bu yüzden "tokens'taki `body`yi 16'dan 18'e çek" tek satırlık çözümü
 * İŞE YARAMIYOR: uygulamanın neredeyse tamamı sabit sayı kullanıyor.
 *
 * 415 noktayı toptan değiştirmeyi de BİLEREK yapmadım. Sebep: bu ekranları
 * göremiyorum (test cihazı desen kilitli) ve denetimin kendi bulgusu
 * "41 `numberOfLines={1}` + 205 sabit `height` yüzünden sistem yazı ölçeği
 * %130'da kırpma var" diyor — yani yazıyı büyütmek sabit yükseklikli
 * kutularda metni KESER. Doğrulayamadığım 415 noktalık görsel bir
 * değişiklik, v1.8.1'de `kotlin/**` ile yaşadığımın aynısı olurdu: testler
 * yeşil, uygulama bozuk.
 *
 * Bu yüzden strateji:
 *   1. Taban burada tek yerde tanımlı ve testli.
 *   2. ALARM ve DOZ yolundaki 39 küçük yazı + dokunma hedefleri elle
 *      düzeltildi (bu ekranlarda küçük yazı doğrudan zarar veriyor).
 *   3. O yol için lint + test kapısı kondu; yeni küçük yazı giremez.
 *   4. Kalan ~376 nokta ölçülmüş bir birikim olarak arşiv kaydında duruyor
 *      ve kilidi açık bir cihazda görsel doğrulama gerektiriyor.
 */

/**
 * Asgari yazı boyutu (dp/sp).
 *
 * WCAG mutlak bir taban vermiyor; Android'in kendi Material kılavuzu gövde
 * metni için 14sp diyor ve TalkBack'i olmayan ama gözlüğünü bulamayan
 * kullanıcı için pratik alt sınır bu. Denetim 16 istiyordu; kritik yolda
 * 14'ü ZORUNLU taban, 16'yı hedef aldım — çünkü 11pt'den 16pt'ye atlamak
 * sabit yükseklikli kutularda kırpma üretiyor, 14 ise üretmiyor.
 */
export const MIN_FONT_SIZE = 14;

/** Gövde metni için hedeflenen boyut (yeni kod bunu kullanmalı). */
export const TARGET_BODY_FONT_SIZE = 16;

/**
 * Asgari dokunma hedefi (dp). Android erişilebilirlik kılavuzu 48dp,
 * WCAG 2.1 AA (2.5.5) 44px diyor; uygulama Android'e özgü olduğundan taban
 * Android kılavuzuna (48dp) çekildi. Üretimde varsayılan parametreyle
 * çağıran yok (ReminderTimes hedefi açıkça `TARGET_TOUCH_TARGET` geçiyor).
 */
export const MIN_TOUCH_TARGET = 48;

/** Hedeflenen dokunma hedefi (yeni kod bunu kullanmalı). */
export const TARGET_TOUCH_TARGET = 48;

export interface HitSlop {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * Verilen yazı boyutunu tabana çeker.
 *
 * Kesirli değerler de doğru çalışır (kod tabanında `11.5`, `12.5`, `13.5`
 * var); tabanın altındaki her şey tabana yükselir, üstündeki hiçbir şeye
 * dokunulmaz. `NaN`/`undefined` gelirse taban döner — bir yazı boyutunun
 * `NaN` olması React Native'de metni GÖRÜNMEZ yapar.
 */
export function clampFontSize(size: number, min: number = MIN_FONT_SIZE): number {
  if (!Number.isFinite(size)) return min;
  return Math.max(min, size);
}

/**
 * Görsel olarak küçük kalması gereken bir dokunma alanını (ikon düğmesi,
 * kapatma çarpısı) YERLEŞİMİ BOZMADAN büyütür.
 *
 * `hitSlop` dokunma alanını kutunun DIŞINA taşırır; genişlik/yükseklik
 * değişmediği için hiçbir şey kaymaz veya kırpılmaz. Bu, göremediğim
 * ekranlarda dokunma hedefini düzeltmenin tek risksiz yolu.
 *
 * @param actualSize Kutunun gerçek kenar uzunluğu (dp)
 * @param target     Ulaşılmak istenen dokunma hedefi (varsayılan 48dp)
 * @returns Her kenara eklenecek taşma; kutu zaten yeterliyse hepsi 0
 */
export function touchTargetHitSlop(actualSize: number, target: number = MIN_TOUCH_TARGET): HitSlop {
  if (!Number.isFinite(actualSize) || actualSize <= 0) {
    const half = Math.ceil(target / 2);
    return { top: half, bottom: half, left: half, right: half };
  }

  const missing = target - actualSize;
  if (missing <= 0) return { top: 0, bottom: 0, left: 0, right: 0 };

  // Iki kenara bolunuyor; tek sayida bir piksel fazlasi verilir ki
  // sonuc hedefin ALTINDA kalmasin.
  const perSide = Math.ceil(missing / 2);
  return { top: perSide, bottom: perSide, left: perSide, right: perSide };
}

/** Kutu ölçüsü dokunma hedefini karşılıyor mu? */
export function meetsTouchTarget(size: number, target: number = MIN_TOUCH_TARGET): boolean {
  return Number.isFinite(size) && size >= target;
}

// ---------------------------------------------------------------------------
// BUYUK SISTEM YAZI OLCEGI — yerlesim esigi.
//
// Sistem yazi olcegi bu degerin ustundeyken yan yana duran "etiket + deger"
// ciftleri dar ekranda birbirini eziyor (baslik hece hece kiriliyor). Ayar
// satirlari bu esikten itibaren degeri/secici altta, tam genislikte gosterir.
// ---------------------------------------------------------------------------

/** Bu sistem yazi olcegi ve ustunde yan yana yerlesimler dikey yigilir. */
export const LARGE_FONT_SCALE_THRESHOLD = 1.3;

/**
 * Android yazi olcegini float32 tutar: Pixel "Buyuk" adimi 1.3 JS'e
 * 1.2999999523... olarak gelir ve `>= 1.3` yanlis false doner (emulatorde
 * olculdu: tam 1.30'da yigilma tetiklenmiyor, 1.31'de tetikleniyor).
 * Esik karsilastirmasi bu float32 yuvarlama payi kadar toleransli yapilir.
 */
const FONT_SCALE_EPSILON = 0.001;

/**
 * Verilen sistem yazi olcegi "buyuk" sayilir mi? Sonlu olmayan / tanimsiz
 * deger `false` doner (varsayilan yerlesim degismez).
 */
export function isLargeFontScale(fontScale: number | undefined | null): boolean {
  return typeof fontScale === 'number' && Number.isFinite(fontScale)
    ? fontScale >= LARGE_FONT_SCALE_THRESHOLD - FONT_SCALE_EPSILON
    : false;
}

// ---------------------------------------------------------------------------
// AVATAR BAS HARFLERI
//
// Avatar dairesinin boyutu dp ile SABIT; icindeki baş harf metni ise sistem
// yazi olcegiyle buyur. font_scale 2.0'da "MK" 36dp dairede "M"ye kirpiliyor ve
// soldan tasiyordu. Baş harfler daireyle birlikte ölçeklenmez: çarpan 1.2 ile
// sınırlanır, tek satır kalır ve sığmazsa küçülür. Okunurluk kaybı yok — daire
// metin için zaten dp boyutundan büyüktür; kullanıcı asıl bilgiyi (ad)
// erişilebilirlik etiketinden ve yanındaki metinden alır.
// ---------------------------------------------------------------------------

/** Avatar baş harflerinde sistem yazı ölçeği tavanı. */
export const AVATAR_MAX_FONT_SIZE_MULTIPLIER = 1.2;

/** Baş harf avatarda sığmadığında en fazla bu orana kadar küçülür. */
export const AVATAR_MIN_FONT_SCALE = 0.7;

/**
 * Avatar içindeki baş harf `Text`'ine yayılacak ortak özellikler: ölçek tavanı,
 * tek satır ve sığdırma. Ortalama için kap `alignItems/justifyContent: center`
 * olmalı (mevcut avatarlarda öyle).
 */
export const AVATAR_INITIALS_TEXT_PROPS = {
  maxFontSizeMultiplier: AVATAR_MAX_FONT_SIZE_MULTIPLIER,
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: AVATAR_MIN_FONT_SCALE,
} as const;

// ---------------------------------------------------------------------------
// KOLAY MOD (seniorModeEnabled) — yalnız bayrak AÇIKKEN devreye giren ölçek.
//
// Neden yalnız bayrakla: Kolay Mod kapalıyken (varsayılan) hiçbir çıktı
// değişmemeli; bu yardımcılar `enabled=false` iken girdiyi AYNEN döndürür.
// Neden başlıklar hariç: ScreenHeader başlığı `numberOfLines={1}`; başlığı
// büyütmek uzun Türkçe başlıkları keser. Yalnız gövde/etiket metni, ortak
// diyalog (ThemedText, CustomAlert), alarm eylem düğmeleri (AlarmActionButtons,
// AlarmMedicineNotFound, AlarmMedicineCard 'Geç mi Kaldım?') ve ilaç listesi
// satırı (MedicineRow: ad, doz satırı, dokunma alanları) büyür; çipler ve
// başlıklar hariç.
// ---------------------------------------------------------------------------

/** Kolay Mod yazı ölçeği çarpanı. */
export const SENIOR_FONT_SCALE = 1.2;

/** Kolay Mod'da ölçeklenen metnin asgari boyutu. */
export const SENIOR_MIN_FONT_SIZE = TARGET_BODY_FONT_SIZE;

/** Kolay Mod'da düğmelerin asgari yüksekliği (dp). */
export const SENIOR_TOUCH_TARGET = 56;

/**
 * Kolay Mod'da sistem yazı ölçeği tavanı. 1.2 × 1.3 ≈ 1.56, bugünkü en kötü
 * durum (1.5) ile aynı büyüklükte; taşmayı sınırlar.
 */
export const SENIOR_MAX_FONT_SIZE_MULTIPLIER = 1.3;

/**
 * Kolay Mod açıksa yazı boyutunu büyütür (en az 16); kapalıysa girdiyi
 * AYNEN döndürür. Sonlu olmayan değer (NaN/Infinity) tabana düşer — NaN
 * `fontSize` React Native'de metni görünmez yapar.
 */
export function seniorFontSize(size: number, enabled: boolean): number {
  if (!enabled) return size;
  if (!Number.isFinite(size)) return SENIOR_MIN_FONT_SIZE;
  return Math.max(SENIOR_MIN_FONT_SIZE, Math.round(size * SENIOR_FONT_SCALE));
}

/**
 * Yazı boyutu `baseSize`'dan `scaledSize`'a çıkınca satır yüksekliğini aynı
 * oranda büyütür; satır yüksekliği yoksa (`undefined`) ya da oran
 * hesaplanamıyorsa girdiyi aynen döndürür.
 */
export function seniorLineHeight(
  lineHeight: number | undefined,
  baseSize: number,
  scaledSize: number
): number | undefined {
  if (lineHeight === undefined || !(baseSize > 0)) return lineHeight;
  return Math.round(lineHeight * (scaledSize / baseSize));
}

/**
 * Kolay Mod stil birleştirici: kapalıyken `base`'i AYNEN (aynı referans)
 * döndürür, açıkken `[base, extra]`. `senior && {...}` deseni kapalıyken stil
 * dizisine `false` ekler ve tek nesne olan stili diziye çevirir; bu yardımcı
 * kapalı moddaki stil prop'unu kod öncesiyle birebir aynı bırakır.
 */
export function withSeniorStyle<B, E>(base: B, extra: E, enabled: boolean): B | [B, E] {
  return enabled ? [base, extra] : base;
}

// ---------------------------------------------------------------------------
// ALARM EKRANI — ikincil eylem yüzeyleri.
//
// Alarm ekranının zemini ilacın kendi rengidir (rastgele bir renk); beyaz yarı
// saydam katmanlar ve %70 beyaz yazı bu zeminde AA'yı geçemiyordu (kırmızıda
// 2,0–2,5:1). Ertele / Atla / "Geç mi Kaldım?" / doz etiketi artık zeminden
// BAĞIMSIZ, opak koyu yüzey + beyaz yazı kullanır. Oranlar a11y testinde
// `contrastRatio` ile doğrulanır.
// ---------------------------------------------------------------------------

/** Alarm ikincil eylem yüzeyi (opak koyu lacivert). */
export const ALARM_ACTION_SURFACE = '#1A1A2E';

/** Alarm ikincil eylem yazısı. ALARM_ACTION_SURFACE üzerinde >= 4,5:1. */
export const ALARM_ACTION_TEXT = '#FFFFFF';

/** Devre dışı (hak bitti) erteleme yüzeyi: koyu ama eylem yüzeyinden ayırt edilir. */
export const ALARM_ACTION_DISABLED_SURFACE = '#3F3F52';

/** Devre dışı erteleme yazısı; WCAG devre dışı için şart koşmasa da okunur kalır. */
export const ALARM_ACTION_DISABLED_TEXT = '#D1D5DB';
