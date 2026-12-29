/**
 * İlaçlarım: Türkçe duyarlı arama ve rozet metinlerinin okunurluğu.
 */
import { darkColors, lightColors } from '../../../contexts/ThemeContext';
import { matchedIngredient, matchesMedicineSearch } from '../../../screens/MedicinesScreen/helpers';
import { MIN_TEXT_CONTRAST, contrastRatio } from '../../../theme/contrast';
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

describe('matchedIngredient', () => {
  const avelox = { name: 'Avelox', activeIngredients: ['Moksifloksasin'] };

  it('ad uymuyorsa eşleşen etken maddeyi verir', () => {
    expect(matchedIngredient(avelox, 'moksi')).toBe('Moksifloksasin');
    expect(matchedIngredient({ name: 'Parol 500 mg' }, 'parasetamol')).toMatch(/parasetamol/i);
  });

  it('ad uyuyorsa, arama boşsa ya da hiçbir şey uymuyorsa yoktur', () => {
    expect(matchedIngredient(avelox, 'avel')).toBeNull();
    expect(matchedIngredient(avelox, ' ')).toBeNull();
    expect(matchedIngredient(avelox, 'insülin')).toBeNull();
  });
});

describe('satır yazısı AA kontrastı', () => {
  describe.each([
    ['açık', lightColors],
    ['koyu', darkColors],
  ])('%s tema', (_name, colors) => {
    const menu = getMenuColors(colors);

    it('rozetler kendi zemininde okunur', () => {
      expect(
        contrastRatio(colors.onWarningContainer, colors.warningContainer)
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(contrastRatio(menu.label, menu.tray)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it.each([
      ['satır', menu.groupSurface],
      ['seçili satır', menu.selectedSurface],
    ])('%s zemininde ad, saat ve azalan stok okunur', (_row, surface) => {
      for (const ink of [menu.label, menu.secondaryText, colors.warningText])
        expect(contrastRatio(ink, surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });
  });
});
