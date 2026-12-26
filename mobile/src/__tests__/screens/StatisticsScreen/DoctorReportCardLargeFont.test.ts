/* global __dirname */
/**
 * Takvim sonundaki 'Hekim ve eczacı klinik raporu' kartı: font ≥1.3'te iki düğme yan yana
 * sığmayıp kenara yapışıyor/taşıyordu. Büyük yazıda alt alta, tam genişlikte yığılır.
 * Düğmeler ortak ClinicalButton'dır (köşeli, en az 48dp, metin sarar); font 1.0 satırı değişmez.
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
    expect((SOURCE.match(/largeFont \? styles\.btnStacked : styles\.btn/g) ?? []).length).toBe(2);
  });

  it('yığma stilleri sütun/tam genişlik', () => {
    expect(SOURCE).toMatch(
      /buttonRowStacked: \{\s*flexDirection: 'column',\s*alignItems: 'stretch'/
    );
    expect(SOURCE).toMatch(/btnStacked: \{\s*flex: 0,\s*alignSelf: 'stretch'/);
  });

  it('iki düğme de ortak ClinicalButton: birincil PDF, ikincil WhatsApp; sabit yeşil yok', () => {
    expect((SOURCE.match(/<ClinicalButton/g) ?? []).length).toBe(2);
    expect(SOURCE).toMatch(/variant="secondary"/);
    expect(SOURCE).not.toMatch(/#16A34A|#22C55E|#DCFCE7|#86EFAC/);
  });
});
