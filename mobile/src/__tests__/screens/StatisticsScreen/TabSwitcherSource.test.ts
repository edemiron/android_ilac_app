/**
 * StatisticsScreen sekme anahtarı — %200 yazı ölçeğinde "Sağlık Karnem" sıkışmaz.
 * Ekranın tamamını render etmek ağır mock gerektirdiği için kaynak sözleşmesi olarak doğrulanır.
 */

/* global __dirname */
import fs from 'fs';
import path from 'path';

const source = fs.readFileSync(
  path.join(__dirname, '..', '..', '..', 'screens', 'StatisticsScreen.tsx'),
  'utf8'
);

describe('StatisticsScreen sekme anahtarı (büyük yazı)', () => {
  it('useLargeFontScale kullanılır', () => {
    expect(source).toMatch(/import \{ useLargeFontScale \} from '..\/hooks\/useLargeFontScale'/);
    expect(source).toMatch(/const largeFont = useLargeFontScale\(\)/);
  });

  it('iki sekme de büyük yazıda yığılmış stile geçer', () => {
    const matches = source.match(/largeFont && styles\.tabButtonStacked/g) ?? [];
    expect(matches).toHaveLength(2);
  });

  it('yığılmış sekme ikon üstte/metin altta sütundur; 48dp hedef taban stilde korunur', () => {
    expect(source).toMatch(/tabButtonStacked: \{\s*flexDirection: 'column'/);
    expect(source).toMatch(/tabButton: \{[^}]*minHeight: 48/s);
  });

  it('sekme metni küçülebilir ve sabit genişlik yok', () => {
    const block = /tabButtonText: \{([^}]*)\}/s.exec(source)?.[1] ?? '';
    expect(block).toMatch(/flexShrink: 1/);
    expect(block).toMatch(/minWidth: 0/);
    expect(block).not.toMatch(/\bwidth:/);
  });
});
