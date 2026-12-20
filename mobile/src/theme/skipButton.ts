/**
 * Ana ekran "Atla" düğmesi (CurrentDoseCard) renkleri.
 *
 * Neden var: kırmızı yazı (#EF4444) koyu temada düğmenin görünen zemininde
 * (kart #1E293B + %10 kırmızı ton ≈ #332C3C) 3,56:1 kalıyordu. Tema `error`
 * token'ı TÜM arayüzde aynı kalır; yalnız bu kullanımda, düğmenin GÖRÜNEN zemini
 * üzerinde `ensureContrast` ile AA (4,5:1) olacak şekilde türetilir. Ton ve
 * doygunluk korunur, yalnız gerekli kadar açılır/koyulaşır; zaten yeterliyse aynen kalır.
 */
import { MIN_TEXT_CONTRAST, compositeOver, ensureContrast } from './contrast';

/** Doz kartı zemini (CurrentDoseCard.currentDoseCard). */
export const DOSE_CARD_SURFACE = { dark: '#1E293B', light: '#FFFFFF' } as const;

/** Kırmızı "hata" tonu (Atla yazısının çıkış rengi). */
const SKIP_INK = { dark: '#EF4444', light: '#DC2626' } as const;

/** Koyu temada düğme tonunun kart üzerindeki opaklığı (açık temada opak #FEF2F2). */
const SKIP_DARK_TINT_ALPHA = 0.1;
const SKIP_LIGHT_SURFACE = '#FEF2F2';

export interface SkipButtonColors {
  /** Düğmenin GÖRÜNEN opak zemini. */
  surface: string;
  /** Kenarlık (süs). */
  border: string;
  /** Yazı ve ikon rengi; `surface` üzerinde >= 4,5:1. */
  ink: string;
}

export function getSkipButtonColors(isDark: boolean): SkipButtonColors {
  const mode = isDark ? 'dark' : 'light';
  const surface = isDark
    ? compositeOver(SKIP_INK.dark, SKIP_DARK_TINT_ALPHA, DOSE_CARD_SURFACE.dark)
    : SKIP_LIGHT_SURFACE;
  return {
    surface,
    border: isDark ? 'rgba(239, 68, 68, 0.35)' : '#FECACA',
    ink: ensureContrast(SKIP_INK[mode], surface, MIN_TEXT_CONTRAST),
  };
}
