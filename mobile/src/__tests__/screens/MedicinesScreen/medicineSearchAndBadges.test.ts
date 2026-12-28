/**
 * İlaçlarım: Türkçe duyarlı arama ve rozet metinlerinin okunurluğu.
 */
import { darkColors, lightColors } from '../../../contexts/ThemeContext';
import {
  getExpiryColor,
  getStockColor,
  matchesMedicineSearch,
} from '../../../screens/MedicinesScreen/helpers';
import { MIN_TEXT_CONTRAST, compositeOver, contrastRatio } from '../../../theme/contrast';
import { getMenuColors } from '../../../theme/menu';

describe('matchesMedicineSearch', () => {
  it.each([
    ['İbuprofen 400', 'ibuprofen'],
    ['İNSÜLİN', 'insulin'],
    ['IŞIL', 'ışıl'],
    ['Ağrı Kesici', 'AGRI'],
    ['Parol 500 mg', '  parol '],
  ])('%s, "%s" aramasıyla bulunur', (name, query) => {
    expect(matchesMedicineSearch({ name }, query)).toBe(true);
  });

  it('kayıtlı etken maddeyle bulunur', () => {
    const medicine = { name: 'Avelox', activeIngredients: ['Moksifloksasin'] };
    expect(matchesMedicineSearch(medicine, 'moksi')).toBe(true);
  });

  it('etken madde kayıtlı değilse yaygın ilacı adından tanır', () => {
    expect(matchesMedicineSearch({ name: 'Parol 500 mg' }, 'parasetamol')).toBe(true);
  });

  it('ilgisiz aramayı eler, boş aramayı geçirir', () => {
    expect(matchesMedicineSearch({ name: 'Parol' }, 'insülin')).toBe(false);
    expect(matchesMedicineSearch({ name: 'Parol' }, '  ')).toBe(true);
  });
});

describe('rozet metni AA kontrastı', () => {
  const inDays = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  };

  describe.each([
    ['açık', lightColors],
    ['koyu', darkColors],
  ])('%s tema', (_name, colors) => {
    it.each([
      ['süresi doldu', () => getExpiryColor(inDays(-5), 7, colors)],
      ['SKT yakında', () => getExpiryColor(inDays(3), 7, colors)],
      ['SKT 90 gün içinde', () => getExpiryColor(inDays(60), 7, colors)],
      ['SKT uzak', () => getExpiryColor(inDays(200), 7, colors)],
      ['stok az', () => getStockColor(2, 5, colors)],
      ['stok azalıyor', () => getStockColor(8, 5, colors)],
      ['stok yeterli', () => getStockColor(50, 5, colors)],
    ])('%s', (_label, getPalette) => {
      const { bg, fg } = getPalette()!;
      const alpha = parseInt(bg.slice(7), 16) / 255;
      const surface = compositeOver(bg.slice(0, 7), alpha, getMenuColors(colors).groupSurface);
      expect(contrastRatio(fg, surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });
  });
});
