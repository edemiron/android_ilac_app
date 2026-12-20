/**
 * "Birincil renkli yazı / açık birincil ton zemin" kalıbı için yazı rengi.
 *
 * Neden var: `withAlpha(colors.primary, α)` zemin üstünde `colors.primary` yazı, zemin
 * primary ile karıştığı için tek başına kontrastı düşürür (Nane #0C8379 yazı / açık
 * turkuaz ton = 3,98:1). Dolgu/kenarlık `primary` olarak KALIR; yalnız YAZI, görünen
 * opak zemin (ton + alttaki yüzey) üstünde `ensureContrast` ile AA (4,5:1) olacak
 * şekilde `primaryText`'ten türetilir. Ton korunur; zaten yeterliyse aynen döner.
 */
import { MIN_TEXT_CONTRAST, compositeOver, ensureContrast } from './contrast';

/**
 * @param colors  Tema renkleri (`primary` ton zemini, `primaryText` yazı çıkış rengi).
 * @param alpha   Ton zeminin opaklığı (0..1; bkz. ALPHA sabitleri).
 * @param surfaces Tonun altındaki olası yüzey(ler) (ör. `colors.background`, `colors.card`);
 *                 yazı HEPSİNDE >= 4,5:1 olur.
 */
export function primaryInkOnTint(
  colors: { primary: string; primaryText: string },
  alpha: number,
  ...surfaces: string[]
): string {
  return surfaces.reduce(
    (ink, surface) =>
      ensureContrast(ink, compositeOver(colors.primary, alpha, surface), MIN_TEXT_CONTRAST),
    colors.primaryText
  );
}

/**
 * `ink` yazı rengini, `tint` renginin `alpha` opaklıktaki zemini üstünde AA'ya (>= 4,5:1) getirir.
 * Zemin her `surfaces` yüzeyi için ayrı görünen opak renk olarak hesaplanır; yazı HEPSİNDE okunur.
 * Ton korunur, zaten yeterliyse `ink` aynen döner. (Ton ile yazı rengi farklıysa: gri ton / yeşil yazı.)
 */
export function inkOnComposite(
  ink: string,
  tint: string,
  alpha: number,
  ...surfaces: string[]
): string {
  return surfaces.reduce(
    (acc, surface) => ensureContrast(acc, compositeOver(tint, alpha, surface), MIN_TEXT_CONTRAST),
    ink
  );
}

/**
 * Herhangi bir sabit vurgu rengi (`color`) için "renkli yazı / `color + alfa` tonlu zemin"
 * kalıbı: ilaç rengi, durum rengi (#10B981, #F59E0B, #3B82F6 …) gibi tema dışı renklerde
 * yazı/ikon >= 4,5:1 olana dek koyulaşır/açılır. Ton korunur; zaten yeterliyse aynen döner.
 * Dolgu/kenarlık `color` KALIR. `alpha` oranı için `hexAlpha('20')` kullan.
 */
export function inkOnTint(color: string, alpha: number, ...surfaces: string[]): string {
  return inkOnComposite(color, color, alpha, ...surfaces);
}

/** `color + '20'` gibi 2 haneli hex alfa eklerinin oranı (ör. 0x20 → 0.1255). */
export const hexAlpha = (hex2: string): number => parseInt(hex2, 16) / 255;

/**
 * `colors.primary + '08'..'33'` (hex) tonlu zeminler için en koyu ton (0x33 = %20) esas alınır:
 * ton koyuldukça zemin `primary`ye yaklaşır, yani kontrast düşer; %20'de AA sağlayan yazı
 * daha açık tonlarda da sağlar. Böylece her kullanım yeri alfayı ayrı hesaplamaz.
 */
export const TINT_INK_ALPHA = 0.2;

interface TintInkColors {
  primary: string;
  primaryText: string;
  background: string;
  card: string;
  surfaceContainer?: string;
  inputBackground?: string;
}

/**
 * Tonlu birincil zemin (`primary + '15'` vb.) üstündeki YAZI ve yazıyla birlikte duran küçük
 * ikon rengi. Zemin altındaki tüm olası yüzeylerde (`background`, `card`, `surfaceContainer`,
 * `inputBackground`) >= 4,5:1 olur. Dolgu/kenarlık `colors.primary` olarak KALIR.
 */
export function primaryTintInk(colors: TintInkColors): string {
  const surfaces = [
    colors.background,
    colors.card,
    colors.surfaceContainer,
    colors.inputBackground,
  ].filter((s): s is string => typeof s === 'string');
  return primaryInkOnTint(colors, TINT_INK_ALPHA, ...surfaces);
}
