/* global __dirname */
/**
 * Ortak bileşenlerde (components/common, barcodeScanner, kök) renkli dolgu üstü yazı
 * kontrastı ve küçük yazı tabanı.
 *
 * - Sabit beyaz yerine dolgudan türetilen yazı rengi >= 4,5:1 olmalı.
 * - 12sp altı (9/10/11) fontSize literali bu alanda kalmamalı.
 */
import * as fs from 'fs';

jest.mock('react-native', () => ({
  StyleSheet: { create: (styles: unknown) => styles },
}));

import * as path from 'path';
import { contrastRatio, pickOnColor, MIN_TEXT_CONTRAST } from '../../../theme/contrast';
import { SCANNER_COLORS, SCANNER_ON_COLORS } from '../../../components/barcodeScanner/styles';

const SRC_ROOT = path.resolve(__dirname, '..', '..', '..');

describe('dolgu üstü yazı kontrastı', () => {
  const FILLS: Record<string, string> = {
    'SOS kırmızı': '#DC2626',
    'SOS gönderildi yeşil': '#10B981',
    'şiddet: hafif': '#059669',
    'şiddet: orta': '#D97706',
    'şiddet: şiddetli': '#DC2626',
    'Atla ve Kaydet': '#EF4444',
    'Şimdi Aldım': '#0D9488',
    'kapat düğmesi': '#1E293B',
    'ters düğme (açık)': '#0F172A',
    'ters düğme (koyu)': '#F8FAFC',
    'kaynak rozeti: doğrulanmış': '#4CAF50',
    'kaynak rozeti: TİTCK': '#2196F3',
  };

  it.each(Object.entries(FILLS))('%s: pickOnColor >= 4,5:1', (_name, fill) => {
    const ratio = contrastRatio(pickOnColor(fill), fill);
    expect(ratio).not.toBeNull();
    expect(ratio as number).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('SOS kırmızıda beyaz kalır (4,83:1 hesaplandı)', () => {
    expect(pickOnColor('#DC2626').toUpperCase()).toBe('#FFFFFF');
    expect(contrastRatio('#FFFFFF', '#DC2626') as number).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('barkod tarayıcı düğmeleri: yazı >= 4,5:1', () => {
    expect(
      contrastRatio(SCANNER_ON_COLORS.onPrimary, SCANNER_COLORS.primary) as number
    ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    expect(
      contrastRatio(SCANNER_ON_COLORS.onHomeButton, SCANNER_COLORS.homeButton) as number
    ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });
});

describe('küçük yazı tabanı (ortak bileşenler)', () => {
  const walk = (dir: string, out: string[] = []): string[] => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === '__tests__') continue;
        walk(p, out);
      } else if (/\.(tsx|ts)$/.test(e.name)) out.push(p);
    }
    return out;
  };

  const rootFiles = fs
    .readdirSync(path.join(SRC_ROOT, 'components'), { withFileTypes: true })
    .filter(e => e.isFile() && e.name.endsWith('.tsx'))
    .map(e => path.join(SRC_ROOT, 'components', e.name));
  const files = [
    ...walk(path.join(SRC_ROOT, 'components', 'common')),
    ...walk(path.join(SRC_ROOT, 'components', 'barcodeScanner')),
    ...walk(path.join(SRC_ROOT, 'components', 'layouts')),
    ...rootFiles,
  ];

  it('12sp altı fontSize literali yok', () => {
    const offenders: string[] = [];
    for (const file of files) {
      fs.readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .forEach((line, i) => {
          // Doğrudan `fontSize: 10` ve dolaylı boyut tabloları (`font: 11`,
          // `labelSize = ... ? 10 : ...`) yakalanır.
          if (
            /fontSize[^,}]*\b(9|10|11)\b/.test(line) ||
            /\b(font|labelSize)\s*[:=][^,}]*\b(9|10|11)\b/.test(line)
          ) {
            offenders.push(`${path.relative(SRC_ROOT, file)}:${i + 1}`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });
});
