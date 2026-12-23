/**
 * Ana ekran "Atla" ve "Ertele" düğmeleri (CurrentDoseCard) renkleri.
 *
 * Neden var: kırmızı yazı (#EF4444) koyu temada düğmenin görünen zemininde
 * (kart #1E293B + %10 kırmızı ton ≈ #332C3C) 3,56:1 kalıyordu. Tema `error`
 * token'ı TÜM arayüzde aynı kalır; yalnız bu kullanımda, düğmenin GÖRÜNEN zemini
 * üzerinde `ensureContrast` ile AA (4,5:1) olacak şekilde türetilir. Ton ve
 * doygunluk korunur, yalnız gerekli kadar açılır/koyulaşır; zaten yeterliyse aynen kalır.
 */
import { compositeOver, ensureContrast } from './contrast';

/** Doz kartı zemini (CurrentDoseCard.currentDoseCard). */
export const DOSE_CARD_SURFACE = { dark: '#1E293B', light: '#FFFFFF' } as const;

/** Kırmızı "hata" tonu (Atla yazısının çıkış rengi). */
const SKIP_INK = { dark: '#EF4444', light: '#DC2626' } as const;

/**
 * Doz kartı ikincil düğmelerinde (Ertele / Atla) hedef kontrast: AA'nın (4,5) üstünde pay
 * bırakır; yuvarlama ve piksel farkında sınırda (4,52:1) kalmasın diye.
 */
export const DOSE_ACTION_MIN_CONTRAST = 4.6;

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
    ink: ensureContrast(SKIP_INK[mode], surface, DOSE_ACTION_MIN_CONTRAST),
  };
}

/** Amber "Ertele" tonu (çıkış rengi). Açık temada #D97706 krem zeminde 3,07:1 kalıyordu. */
const SNOOZE_INK = { dark: '#F59E0B', light: '#D97706' } as const;
const SNOOZE_DARK_TINT_ALPHA = 0.12;
const SNOOZE_LIGHT_SURFACE = '#FFFBEB';

export function getSnoozeButtonColors(isDark: boolean): SkipButtonColors {
  const mode = isDark ? 'dark' : 'light';
  const surface = isDark
    ? compositeOver(SNOOZE_INK.dark, SNOOZE_DARK_TINT_ALPHA, DOSE_CARD_SURFACE.dark)
    : SNOOZE_LIGHT_SURFACE;
  return {
    surface,
    border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
    ink: ensureContrast(SNOOZE_INK[mode], surface, DOSE_ACTION_MIN_CONTRAST),
  };
}
