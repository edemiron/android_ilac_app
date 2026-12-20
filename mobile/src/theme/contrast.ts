/**
 * WCAG göreli parlaklık / kontrast yardımcıları.
 *
 * Neden var: vurgu paletlerinden (palettes.ts) beşinde beyaz yazı AA'yı
 * geçemiyordu (Okyanus 2,77:1, Gün Batımı 2,80:1, koyu temada mint 2,49:1).
 * `textOnPrimary` artık etkin primary renge göre ThemeContext'te hesaplanır.
 * Açık tema primary'leri 2026-12'de HSL açıklığı düşürülerek AA (4,5:1) yapıldı;
 * HSL yardımcıları (`withLightness`, `shiftLightness`) palet türevleri içindir.
 */

const DARK_ON_COLOR = '#0F172A';
const LIGHT_ON_COLOR = '#FFFFFF';

/** Büyük/kalın metin için WCAG AA tabanı. Düğme etiketleri bu sınıfta sayılır. */
export const MIN_LARGE_TEXT_CONTRAST = 3;

/** Normal metin için WCAG AA tabanı. Birincil düğme yazısı bu eşikle doğrulanır. */
export const MIN_TEXT_CONTRAST = 4.5;

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** `#RGB` / `#RRGGBB` → [r, g, b] (0..255). Çözülemeyen değer için null. */
function parseHex(hex: string): [number, number, number] | null {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) {
    h = h
      .split('')
      .map(c => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** `#RGB` / `#RRGGBB` → göreli parlaklık (0..1). Çözülemeyen değer için null. */
export function relativeLuminance(hex: string): number | null {
  const rgb = parseHex(hex);
  if (rgb === null) return null;
  const [r, g, b] = rgb;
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
 * Dolgu rengi (`background`) üzerine konacak yazı/ikon rengi: koyu lacivert ya da beyaz,
 * hangisi daha yüksek kontrast veriyorsa. Çözülemeyen renk için beyaz (eski davranış).
 *
 * Koyu temadaki parlak vurgu renkleri (Nane #14B8A6 vb.) üstünde beyaz 1,9–2,7:1 kalır;
 * bu yardımcı orada koyu yazıyı seçer (>= 4,5:1).
 */
export function pickOnColor(background: string): string {
  const white = contrastRatio(LIGHT_ON_COLOR, background);
  const dark = contrastRatio(DARK_ON_COLOR, background);
  if (white === null || dark === null) return LIGHT_ON_COLOR;
  return white >= dark ? LIGHT_ON_COLOR : DARK_ON_COLOR;
}

/**
 * `background` üzerinde okunur ön plan rengi.
 *
 * `preferred` yeterliyse (>= minRatio) AYNEN korunur — yani mevcut marka görünümü
 * yalnızca gerçekten okunmayan durumlarda değişir. Yetersizse beyaz/koyu lacivert
 * arasında daha yüksek kontrastlı olan seçilir (`pickOnColor`).
 */
export function readableOn(
  background: string,
  preferred: string = LIGHT_ON_COLOR,
  minRatio: number = MIN_LARGE_TEXT_CONTRAST
): string {
  const current = contrastRatio(preferred, background);
  if (current === null) return preferred; // çözülemeyen renk: dokunma
  if (current >= minRatio) return preferred;
  return pickOnColor(background);
}

/** Hex → HSL (h: 0..360, s/l: 0..1). Akromatik renkte h=0, s=0. Çözülemezse null. */
export function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const rgb = parseHex(hex);
  if (rgb === null) return null;
  const [r, g, b] = rgb.map(v => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Bileşen değerini 0..255 tamsayıya yuvarlayıp iki haneli hex yapar. */
const toHexByte = (v: number): string => Math.round(v).toString(16).padStart(2, '0');

/**
 * `alpha` (0..1) opaklıkta `foreground` rengini opak `background` üzerine bindirip
 * ortaya çıkan GÖRÜNEN opak rengi (`#RRGGBB`) döndürür. Yarı saydam katmanların
 * (çip zemini, düğme tonu) gerçek kontrastını ölçmek içindir. Çözülemezse `background`.
 */
export function compositeOver(foreground: string, alpha: number, background: string): string {
  const fg = parseHex(foreground);
  const bg = parseHex(background);
  if (fg === null || bg === null) return background;
  const a = clamp01(alpha);
  const mixed = fg.map((v, i) => v * a + bg[i] * (1 - a));
  return `#${mixed.map(toHexByte).join('')}`.toUpperCase();
}

/** HSL → büyük harfli `#RRGGBB`. s ve l 0..1 aralığına kısılır; h modüler alınır. */
export function hslToHex(h: number, s: number, l: number): string {
  const sat = clamp01(s);
  const lig = clamp01(l);
  const hue = ((h % 360) + 360) % 360;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number): string => {
    const k = (n + hue / 30) % 12;
    const c = lig - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

/** Tonu (H) ve doygunluğu (S) koruyup açıklığı `l` (0..1) yapar. Çözülemezse girdi aynen döner. */
export function withLightness(hex: string, l: number): string {
  const hsl = hexToHsl(hex);
  return hsl === null ? hex : hslToHex(hsl.h, hsl.s, l);
}

/** Açıklığı `delta` kadar kaydırır (H ve S korunur). Çözülemezse girdi aynen döner. */
export function shiftLightness(hex: string, delta: number): string {
  const hsl = hexToHsl(hex);
  return hsl === null ? hex : hslToHex(hsl.h, hsl.s, hsl.l + delta);
}

/** Metin türevi için açıklık adımı (1 puan): ton/doygunluk korunur, kademeli koyulaşır/açılır. */
const TEXT_STEP = 0.01;

/**
 * `foreground` rengini, `background` üzerinde en az `minRatio` kontrast verecek kadar
 * koyulaştırır (zemin açıksa) ya da açar (zemin koyuysa). Ton ve doygunluk korunur.
 *
 * Zaten yeterliyse AYNEN döner; çözülemeyen renkte girdiyi değiştirmez. Birincil rengin
 * METİN olarak kullanılması içindir (dolgu rengi `primary` olduğu gibi kalır).
 */
export function ensureContrast(
  foreground: string,
  background: string,
  minRatio: number = MIN_TEXT_CONTRAST
): string {
  const start = contrastRatio(foreground, background);
  const hsl = hexToHsl(foreground);
  if (start === null || hsl === null || start >= minRatio) return foreground;
  const direction = pickOnColor(background) === DARK_ON_COLOR ? -1 : 1;
  for (let l = hsl.l + direction * TEXT_STEP; l >= 0 && l <= 1; l += direction * TEXT_STEP) {
    const candidate = hslToHex(hsl.h, hsl.s, l);
    if ((contrastRatio(candidate, background) ?? 0) >= minRatio) return candidate;
  }
  return pickOnColor(background);
}
