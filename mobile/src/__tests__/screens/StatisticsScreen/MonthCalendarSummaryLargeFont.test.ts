/* global __dirname */
/**
 * Uyum Takvimi gün özeti: font 2.0'da tarih başlığı ile 'Dozları gör' düğmesi yan yana
 * sığmayıp tarih dört satıra bölünüyordu. Büyük yazıda satır yığılır, düğme tam genişlik olur.
 */
import fs from 'fs';
import path from 'path';

const SOURCE = fs
  .readFileSync(
    path.resolve(__dirname, '../../../screens/StatisticsScreen/components/MonthCalendarView.tsx'),
    'utf8'
  )
  .replace(/\r\n/g, '\n');

describe('MonthCalendarView gün özeti büyük yazı yerleşimi', () => {
  it('useLargeFontScale ile özet satırı ve düğme yığılır', () => {
    expect(SOURCE).toMatch(/const largeFont = useLargeFontScale\(\)/);
    expect(SOURCE).toMatch(/styles\.summaryTopRow, largeFont && styles\.summaryTopRowStacked/);
    expect(SOURCE).toMatch(/largeFont \? styles\.inspectButtonStacked/);
  });

  it('yığma stilleri sütun/tam genişlik, düğme 48dp tabanını korur', () => {
    expect(SOURCE).toMatch(
      /summaryTopRowStacked: \{\s*flexDirection: 'column',\s*alignItems: 'stretch'/
    );
    expect(SOURCE).toMatch(/inspectButtonStacked: \{\s*alignSelf: 'stretch'/);
    // 'Dozları gör' ortak ClinicalButton'dır: 48dp tabanı bileşenden gelir.
    expect(SOURCE).toMatch(/<ClinicalButton[^>]*title=\{isTr \? 'Dozları gör'/s);
  });
});
