/**
 * "Kutu" tasarımının renkleri: gün, dört gözlü bir ilaç kutusudur.
 * Şartname: docs/design/yeniden-tasarim/README.md.
 *
 * Kutu açık ve koyu temada AYNI koyu yüzeydir; bu yüzden ThemeColors'tan türemez, yalnız vurgu
 * paletine göre değişir. Kontrastlar `__tests__/theme/pillbox.test.ts` ile sabitlenir.
 */
import { useAccent } from '../contexts/AccentContext';
import type { AccentId } from './palettes';

interface PillboxShades {
  /** Ekranın üst bölümü. */
  base: string;
  /** Kutunun gövdesi ve üst bölümdeki ikon düğmeleri. */
  tray: string;
  /** Doz alınınca kapanan kapak. */
  lid: string;
  /** Gözün içi. */
  well: string;
  /** `base` ve `tray` üstünde ikinci satır yazısı. */
  mutedInk: string;
  /** "Aldım" düğmesi. */
  take: string;
}

const SHADES: Record<AccentId, PillboxShades> = {
  mint: {
    base: '#0D403B',
    tray: '#19605A',
    lid: '#3F9D92',
    well: '#072925',
    mutedInk: '#C4E0DB',
    take: '#C9F4E9',
  },
  ocean: {
    base: '#0B3B54',
    tray: '#165A7C',
    lid: '#4596BF',
    well: '#062536',
    mutedInk: '#C3DDED',
    take: '#CDECFB',
  },
  sunset: {
    base: '#54260A',
    tray: '#7C3C14',
    lid: '#C4733C',
    well: '#371703',
    mutedInk: '#F0D6C4',
    take: '#FFE2CC',
  },
  forest: {
    base: '#0B3F2E',
    tray: '#176149',
    lid: '#409B78',
    well: '#06281D',
    mutedInk: '#C5E2D5',
    take: '#CDF5E1',
  },
  lavender: {
    base: '#33236A',
    tray: '#4F3B95',
    lid: '#8A74D6',
    well: '#201447',
    mutedInk: '#DCD3F7',
    take: '#E7DEFF',
  },
  cherry: {
    base: '#581229',
    tray: '#80233F',
    lid: '#C25A78',
    well: '#390818',
    mutedInk: '#F3CDD7',
    take: '#FFDDE4',
  },
};

/** Paletten bağımsız kutu renkleri. Durum yalnız renkle değil, işaret ve yazıyla da anlatılır. */
const SHARED = {
  ink: '#FFFFFF',
  /** "Aldım" yazısı. */
  onTake: '#0C1A18',
  /** İkincil düğme çerçevesi. */
  outline: 'rgba(255, 255, 255, 0.55)',
  hairline: 'rgba(255, 255, 255, 0.16)',
  missed: '#FF9D94',
  onMissed: '#4A0A0A',
  /** Kutu üstünde "3 saat geçti" yazısı. */
  missedInk: '#FFC2BB',
  late: '#FFD27A',
  onLate: '#3B2500',
  /** SOS: beyaz zemin, kırmızı yazı. */
  sosInk: '#B91C1C',
} as const;

export type PillboxColors = PillboxShades &
  typeof SHARED & {
    /** Erken ya da geç alım düğmesinin soluk dolgusu: `take`, %22 opak. */
    takeSoft: string;
  };

export function getPillboxColors(accentId: AccentId): PillboxColors {
  const shades = SHADES[accentId] ?? SHADES.mint;
  return { ...shades, ...SHARED, takeSoft: `${shades.take}38` };
}

export function usePillboxColors(): PillboxColors {
  return getPillboxColors(useAccent().palette.id);
}
