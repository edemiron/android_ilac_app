/* global __dirname */
/**
 * Takvim sonundaki 'Hekim & Eczacı Klinik Raporu' kartı: font ≥1.3'te iki düğme yan yana
 * sığmayıp kenara yapışıyor/taşıyordu. Büyük yazıda alt alta, tam genişlikte yığılır;
 * metinler flexShrink alır; 48dp taban korunur. Font 1.0 stilleri değişmez.
 */
import fs from 'fs';
import path from 'path';

const SOURCE = fs
  .readFileSync(
    path.resolve(__dirname, '../../../screens/StatisticsScreen/components/DoctorReportCard.tsx'),
    'utf8'
  )
  .replace(/\r\n/g, '\n');

describe('DoctorReportCard büyük yazı yerleşimi', () => {
  it('useLargeFontScale ile düğme satırı ve iki düğme yığılır', () => {
    expect(SOURCE).toMatch(/const largeFont = useLargeFontScale\(\)/);
    expect(SOURCE).toMatch(/styles\.buttonRow, largeFont && styles\.buttonRowStacked/);
    expect((SOURCE.match(/largeFont && styles\.btnStacked/g) ?? []).length).toBe(2);
  });

  it('yığma stilleri sütun/tam genişlik, düğmeler 48dp tabanını korur', () => {
    expect(SOURCE).toMatch(
      /buttonRowStacked: \{\s*flexDirection: 'column',\s*alignItems: 'stretch'/
    );
    expect(SOURCE).toMatch(/btnStacked: \{\s*flex: 0,\s*alignSelf: 'stretch'/);
    expect((SOURCE.match(/minHeight: MIN_TOUCH_TARGET/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it('düğme metinleri flexShrink alır', () => {
    expect(SOURCE).toMatch(/exportBtnText: \{\s*flexShrink: 1/);
    expect(SOURCE).toMatch(/whatsappBtnText: \{\s*flexShrink: 1/);
  });
});
