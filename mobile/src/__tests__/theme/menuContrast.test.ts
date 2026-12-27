/**
 * Menü dili ("Dolu Göz") kontrast kapısı: 6 vurgu paleti x 2 tema.
 *
 * Göz, seçili zemin ve satır yazıları kullanıcının seçtiği palete göre değişir; bir palet
 * eklendiğinde ya da türetim değiştiğinde menülerin okunurluğu burada kontrol edilir.
 */
jest.mock('@react-native-async-storage/async-storage', () => ({}));

import { darkColors, lightColors, type ThemeColors } from '../../contexts/ThemeContext';
import { contrastRatio, MIN_LARGE_TEXT_CONTRAST, MIN_TEXT_CONTRAST } from '../../theme/contrast';
import { getMenuColors, getSwitchColors } from '../../theme/menu';
import { ACCENT_LIST, derivePrimaryTokens } from '../../theme/palettes';

const CASES = ACCENT_LIST.flatMap(palette =>
  [false, true].map(isDark => {
    const base = isDark ? darkColors : lightColors;
    const colors: ThemeColors = {
      ...base,
      ...derivePrimaryTokens(palette, isDark, base.textOnPrimary, base.surfaceContainer),
    };
    return { name: `${palette.id} / ${isDark ? 'koyu' : 'açık'}`, colors };
  })
);

const ratio = (a: string, b: string) => contrastRatio(a, b) ?? 0;

describe.each(CASES)('menü renkleri: $name', ({ colors }) => {
  const menu = getMenuColors(colors);

  it('göz içindeki glif/etiket, göz dolgusunda >= 4,5:1', () => {
    expect(ratio(menu.onEye, menu.eyeFill)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('dolu göz, durduğu yüzeyden >= 3:1 ayrışır (grup, seçili zemin)', () => {
    expect(ratio(menu.eyeFill, menu.groupSurface)).toBeGreaterThanOrEqual(MIN_LARGE_TEXT_CONTRAST);
    expect(ratio(menu.eyeFill, menu.selectedSurface)).toBeGreaterThanOrEqual(
      MIN_LARGE_TEXT_CONTRAST
    );
  });

  it('boş halka grup yüzeyinde >= 3:1', () => {
    expect(ratio(menu.eyeRing, menu.groupSurface)).toBeGreaterThanOrEqual(MIN_LARGE_TEXT_CONTRAST);
  });

  it.each(['groupSurface', 'selectedSurface', 'tray', 'headerAction'] as const)(
    'etiket ve ikinci satır %s üstünde >= 4,5:1',
    surface => {
      expect(ratio(menu.label, menu[surface])).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ratio(menu.secondaryText, menu[surface])).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  );

  it('yıkıcı satır yazısı grup ve başlık düğmesi yüzeyinde >= 4,5:1', () => {
    expect(ratio(menu.danger, menu.groupSurface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    expect(ratio(menu.danger, menu.headerAction)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('kapalı anahtar: topuz hem raydan hem karttan >= 3:1 ayrılır', () => {
    const sw = getSwitchColors(colors, false);
    for (const surface of [sw.trackColor.false, menu.groupSurface]) {
      expect(ratio(sw.thumbColor, surface)).toBeGreaterThanOrEqual(MIN_LARGE_TEXT_CONTRAST);
    }
  });

  it('açık anahtar: raydaki topuz >= 3:1, ray yüzeyden >= 3:1', () => {
    const sw = getSwitchColors(colors, true);
    expect(ratio(sw.thumbColor, sw.trackColor.true)).toBeGreaterThanOrEqual(
      MIN_LARGE_TEXT_CONTRAST
    );
    expect(ratio(sw.trackColor.true, menu.groupSurface)).toBeGreaterThanOrEqual(
      MIN_LARGE_TEXT_CONTRAST
    );
  });
});
