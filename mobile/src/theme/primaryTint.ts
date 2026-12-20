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
