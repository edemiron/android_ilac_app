/**
 * Menü dili "Dolu Göz": tüm menülerin (alt çubuk, ayar listesi, seçim/eylem sheet'i, sekme,
 * çip) ortak ölçü ve renk kaynağı. Şartname: docs/design/DOLU_GOZ_MENU_DILI.md.
 *
 * Kurallar:
 *  - Seçili olan her şey DOLU GÖZ taşır: `eyeFill` dolgulu tam yuvarlak + içinde glif.
 *  - Yuvarlak = durum (göz, çip, segment). Köşeli (`radius.action`) = eylem (düğme, Ekle).
 *  - Kırmızı yalnız yıkıcı/acil eylemde.
 *
 * Seçili kap için `primaryContainer` DEĞİL `primaryLight` kullanılır: ilki vurgu paletine göre
 * türetilmez (her palette teal kalır), ikincisi türetilir.
 */
import type { ThemeColors } from '../contexts/ThemeContext';

export const MENU = {
  radius: { action: 12, tile: 12, group: 20, sheet: 24, round: 999 },
  /** Göz çapları. `tab` alt çubukta ikonun arkasındaki yatay göz. */
  eye: { sm: 20, md: 24, day: 36, tabWidth: 56, tabHeight: 32 },
  /** Satır yükseklikleri (en az). */
  row: { list: 64, sheet: 56, touch: 48 },
  icon: { row: 24, header: 22, glyph: 16 },
} as const;

export interface MenuColors {
  eyeFill: string;
  onEye: string;
  eyeRing: string;
  /** Seçili satır/çip/dilim zemini. */
  selectedSurface: string;
  /** Segment yatağı. */
  tray: string;
  groupSurface: string;
  /** Grup kenarı ve satır ayırıcısı. */
  hairline: string;
  /** Yalnız ikincil düğme ve seçilmemiş çip çerçevesi. */
  outline: string;
  /** Başlık düğmesi zemini. */
  headerAction: string;
  label: string;
  /** İkinci satır ve seçilmemiş etiket. (`value` adı kullanılmaz: reanimated eklentisi satır içi
   *  stildeki `.value` erişimini paylaşımlı değer sanıp sarmalar.) */
  secondaryText: string;
  icon: string;
  danger: string;
}

export function getMenuColors(colors: ThemeColors): MenuColors {
  return {
    eyeFill: colors.primary,
    onEye: colors.textOnPrimary,
    eyeRing: colors.textMuted,
    selectedSurface: colors.primaryLight,
    tray: colors.surfaceContainerHigh,
    groupSurface: colors.card,
    hairline: colors.tabBarBorder,
    outline: colors.outline,
    headerAction: colors.surfaceContainerHigh,
    label: colors.text,
    secondaryText: colors.textSecondary,
    icon: colors.textSecondary,
    danger: colors.error,
  };
}

/**
 * Sistem anahtarının tek renk kümesi. Kapalıyken topuz koyu, ray açıktır: beyaz topuz beyaz
 * kartın üstünde kayboluyordu.
 */
export function getSwitchColors(colors: ThemeColors, value: boolean) {
  const menu = getMenuColors(colors);
  return {
    trackColor: { false: menu.tray, true: menu.eyeFill },
    thumbColor: value ? menu.onEye : menu.eyeRing,
  };
}
