/**
 * Palettes — Sprint 63.
 *
 * 6 accent palette. Her palette light + dark mode için primary rengi tanımlar.
 * Settings'te AccentColorSection ile seçilir; useUserProfile.accentColor'da saklanır.
 *
 * AA 2026-12: açık tema primary'leri yalnız HSL açıklığı düşürülerek (ton ve doygunluk
 * korunarak) beyaz yazıyla >=4,6:1 yapıldı. Palet kimlikleri (AccentId) DEĞİŞMEZ:
 * profilde yalnız kimlik saklanır, hex saklanmaz.
 */

import {
  MIN_TEXT_CONTRAST,
  ensureContrast,
  readableOn,
  shiftLightness,
  withLightness,
} from './contrast';

export type AccentId = 'ocean' | 'sunset' | 'forest' | 'lavender' | 'cherry' | 'mint';

export interface AccentPalette {
  id: AccentId;
  nameTr: string;
  nameEn: string;
  /** Light tema primary rengi */
  lightPrimary: string;
  /** Dark tema primary rengi */
  darkPrimary: string;
  /** 6-yatay chip için önizleme rengi (light). `lightPrimary` ile aynı tutulur. */
  preview: string;
}

export const ACCENT_PALETTES: Record<AccentId, AccentPalette> = {
  ocean: {
    id: 'ocean',
    nameTr: 'Okyanus',
    nameEn: 'Ocean',
    lightPrimary: '#0B7CB0', // Sky 500'den koyulaştırıldı (#0EA5E9, 2,77:1); beyaz 4,64:1
    darkPrimary: '#38BDF8', // Sky 400
    preview: '#0B7CB0',
  },
  sunset: {
    id: 'sunset',
    nameTr: 'Gün Batımı',
    nameEn: 'Sunset',
    lightPrimary: '#C35305', // Orange 500'den koyulaştırıldı (#F97316, 2,80:1); beyaz 4,61:1
    darkPrimary: '#FB923C', // Orange 400
    preview: '#C35305',
  },
  forest: {
    id: 'forest',
    nameTr: 'Orman',
    nameEn: 'Forest',
    lightPrimary: '#04855D', // Emerald 600'den koyulaştırıldı (#059669, 3,77:1); beyaz 4,65:1
    darkPrimary: '#34D399', // Emerald 400
    preview: '#04855D',
  },
  lavender: {
    id: 'lavender',
    nameTr: 'Lavanta',
    nameEn: 'Lavender',
    lightPrimary: '#8553F5', // Violet 500'den koyulaştırıldı (#8B5CF6, 4,23:1); beyaz 4,61:1
    darkPrimary: '#A78BFA', // Violet 400
    preview: '#8553F5',
  },
  cherry: {
    id: 'cherry',
    nameTr: 'Kiraz',
    nameEn: 'Cherry',
    lightPrimary: '#E11D48', // Rose 600 (değişmedi; beyaz 4,70:1)
    darkPrimary: '#FB7185', // Rose 400
    preview: '#E11D48',
  },
  mint: {
    id: 'mint',
    nameTr: 'Nane (Klinik Teal)',
    nameEn: 'Mint (Clinical Teal)',
    lightPrimary: '#0C8379', // Teal 600'den koyulaştırıldı (#0D9488, 3,74:1); beyaz 4,63:1
    darkPrimary: '#14B8A6', // Teal 500
    preview: '#0C8379',
  },
};

export const DEFAULT_ACCENT: AccentId = 'mint'; // Mevcut primary'a en yakın
export const ACCENT_LIST: AccentPalette[] = Object.values(ACCENT_PALETTES);

export interface PrimaryTokens {
  primary: string;
  textOnPrimary: string;
  /** Birincil rengin METİN olarak kullanımı (zemin üstünde >= 4,5:1). Dolgu için `primary`. */
  primaryText: string;
  primaryDark: string;
  primaryLight: string;
  primaryFixed: string;
  gradientStart: string;
  gradientEnd: string;
}

/** primaryDark: açıkta -10, koyuda +10 açıklık puanı (vurgu tonu). */
const EMPHASIS_STEP = 0.1;
/** Açık tema primaryLight açıklığı (Teal 100 benzeri hafif ton / kap zemini). */
const TINT_LIGHTNESS = 0.94;
/** Koyu tema primaryLight açıklığı (Teal 900 benzeri koyu kap zemini). */
const SHADE_LIGHTNESS = 0.18;

/**
 * Etkin vurgu paletinden birincil renk ailesini türetir (ThemeContext kullanır).
 *
 * - primaryDark: "vurgu" tonu. Açık temada primary'den daha KOYU, koyu temada daha AÇIK
 *   (base lightColors/darkColors'taki Teal 800 / Teal 400 anlamıyla uyumlu).
 * - primaryLight: "hafif ton / kap zemini". Açık temada çok açık, koyu temada çok koyu.
 * - Gradyan: textOnGradient iki temada da beyaz olduğundan her iki uç da AA açık
 *   primary'den türer (beyaz >=4,5:1).
 * - textOnPrimary: tercih edilen renk 4,5:1'i geçiyorsa AYNEN korunur.
 * - primaryText: primary'nin metin türevi; `textBackground` (en kötü yaygın zemin) üstünde
 *   >= 4,5:1 olana dek koyulaştırılır/açılır. Zaten yeterliyse primary ile aynıdır.
 */
export function derivePrimaryTokens(
  palette: AccentPalette,
  isDark: boolean,
  preferredOnPrimary: string,
  textBackground: string
): PrimaryTokens {
  const primary = isDark ? palette.darkPrimary : palette.lightPrimary;
  const fixedDeep = shiftLightness(palette.lightPrimary, -EMPHASIS_STEP);
  return {
    primary,
    textOnPrimary: readableOn(primary, preferredOnPrimary, MIN_TEXT_CONTRAST),
    primaryText: ensureContrast(primary, textBackground, MIN_TEXT_CONTRAST),
    primaryDark: isDark ? shiftLightness(primary, EMPHASIS_STEP) : fixedDeep,
    primaryLight: withLightness(primary, isDark ? SHADE_LIGHTNESS : TINT_LIGHTNESS),
    primaryFixed: palette.lightPrimary,
    gradientStart: palette.lightPrimary,
    gradientEnd: fixedDeep,
  };
}
