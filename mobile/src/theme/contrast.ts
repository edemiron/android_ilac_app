/**
 * WCAG göreli parlaklık / kontrast yardımcıları.
 *
 * Neden var: vurgu paletlerinden (palettes.ts) beşinde beyaz yazı AA'yı
 * geçemiyordu (Okyanus 2,77:1, Gün Batımı 2,80:1, koyu temada mint 2,49:1).
 * `textOnPrimary` artık etkin primary renge göre ThemeContext'te hesaplanır.
 */

const DARK_ON_COLOR = '#0F172A';
const LIGHT_ON_COLOR = '#FFFFFF';

/** Büyük/kalın metin için WCAG AA tabanı. Düğme etiketleri bu sınıfta sayılır. */
export const MIN_LARGE_TEXT_CONTRAST = 3;

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** `#RGB` / `#RRGGBB` → göreli parlaklık (0..1). Çözülemeyen değer için null. */
export function relativeLuminance(hex: string): number | null {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) {
    h = h
      .split('')
      .map(c => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** İki renk arasındaki WCAG kontrast oranı (1..21). Çözülemezse null. */
export function contrastRatio(a: string, b: string): number | null {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  if (la === null || lb === null) return null;
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * `background` üzerinde okunur ön plan rengi.
 *
 * `preferred` yeterliyse (>= minRatio) AYNEN korunur — yani mevcut marka görünümü
 * yalnızca gerçekten okunmayan durumlarda değişir. Yetersizse beyaz/koyu lacivert
 * arasında daha yüksek kontrastlı olan seçilir.
 */
export function readableOn(
  background: string,
  preferred: string = LIGHT_ON_COLOR,
  minRatio: number = MIN_LARGE_TEXT_CONTRAST
): string {
  const current = contrastRatio(preferred, background);
  if (current === null) return preferred; // çözülemeyen renk: dokunma
  if (current >= minRatio) return preferred;
  const white = contrastRatio(LIGHT_ON_COLOR, background) ?? 0;
  const dark = contrastRatio(DARK_ON_COLOR, background) ?? 0;
  return white >= dark ? LIGHT_ON_COLOR : DARK_ON_COLOR;
}
