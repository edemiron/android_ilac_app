/**
 * StatisticsScreen sekme anahtarı — "Dolu Göz" menü dili: ortak SegmentTabs kullanılır.
 * Büyük yazıda etiketin sarması SegmentTabs'ın işidir (sabit yükseklik yok, etiket 2 satıra
 * kadar sarar); ekranda elle yazılmış sekme düğmesi ve sabit renk kalmamalıdır.
 * Ekranın tamamını render etmek ağır mock gerektirdiği için kaynak sözleşmesi olarak doğrulanır.
 */

/* global __dirname */
import fs from 'fs';
import path from 'path';

const source = fs
  .readFileSync(path.join(__dirname, '..', '..', '..', 'screens', 'StatisticsScreen.tsx'), 'utf8')
  .replace(/\r\n/g, '\n');

describe('StatisticsScreen sekme anahtarı (SegmentTabs)', () => {
  it('iki görünüm ortak SegmentTabs ile seçilir', () => {
    expect(source).toMatch(/import \{ SegmentTabs \} from '..\/components\/common\/SegmentTabs'/);
    expect(source).toMatch(/key: 'overview'/);
    expect(source).toMatch(/key: 'calendar'/);
    expect(source).toMatch(/value=\{activeStatsTab\}/);
    expect(source).toMatch(/onChange=\{setActiveStatsTab\}/);
  });

  it('elle yazılmış sekme düğmesi ve sabit renk kalmadı', () => {
    expect(source).not.toMatch(/accessibilityRole="tab"/);
    expect(source).not.toMatch(/tabButton/);
    expect(source).not.toMatch(/rgba\(30, 41, 59/);
    expect(source).not.toMatch(/#F1F5F9/);
  });

  it('dönem seçici segment değil çiptir: ekranda ikinci segment yok', () => {
    expect((source.match(/<SegmentTabs/g) ?? []).length).toBe(1);
  });

  it('kök sekme başlığında geri düğmesi yok', () => {
    expect(source).not.toMatch(/showBack/);
  });

  it('rapor süresi seçimi OptionSheet ile yapılır (7, 30, 90 gün)', () => {
    expect(source).toMatch(/<OptionSheet/);
    expect(source).toMatch(/REPORT_DAYS = \[7, 30, 90\] as const/);
    expect(source).toMatch(/onSelect=\{handleGeneratePDF\}/);
  });
});
