/* global __dirname */
/**
 * Tipografi tabani + yerlesim sabitleri.
 *
 * - tokens.typography icinde 14sp (a11y MIN_FONT_SIZE) altinda boyut kalmaz.
 * - Tipografi/tablet grubunun sahip oldugu merkezi dosyalarda 14sp altinda
 *   `fontSize` literali kalmaz (a11y.test.ts kapisi alarm/doz yolunu kapsar;
 *   bu test merkezi bilesenleri ve Premium/Kolay Mod ekranlarini kapsar).
 * - layout sabitleri (okunur genislik 640, tablet tavan 980, tablet kisa kenar 600).
 */

import fs from 'fs';
import path from 'path';

import { MIN_FONT_SIZE } from '../../theme/a11y';
import { typography, layout } from '../../theme/tokens';

const SRC_ROOT = path.resolve(__dirname, '..', '..');

const FLOOR_FILES = [
  'components/common/ThemedText.tsx',
  'components/common/ClinicalButton.tsx',
  'components/common/SegmentTabs.tsx',
  'components/common/ScreenHeader.tsx',
  'components/common/EmergencySosModal.tsx',
  'screens/PremiumScreen.tsx',
  'screens/HomeScreen/components/SeniorHomeView.tsx',
];

describe('tipografi tabani', () => {
  it('tokens.typography: tum yazi boyutlari >= MIN_FONT_SIZE', () => {
    const offenders = Object.entries(typography)
      .filter(([key]) => !key.startsWith('lineHeight'))
      .filter(([, value]) => value < MIN_FONT_SIZE)
      .map(([key, value]) => `${key}=${value}`);
    expect(offenders).toEqual([]);
  });

  it('tokens.typography: satir yuksekligi yazi boyutundan kucuk degil', () => {
    expect(typography.lineHeightBody).toBeGreaterThanOrEqual(typography.body);
    expect(typography.lineHeightTitle).toBeGreaterThanOrEqual(typography.headline);
  });

  it('kapsanan dosyalar bulunuyor (kapinin bos calismadiginin kaniti)', () => {
    const existing = FLOOR_FILES.filter(rel => fs.existsSync(path.join(SRC_ROOT, rel)));
    expect(existing).toEqual(FLOOR_FILES);
  });

  it(`merkezi bilesenlerde fontSize < ${MIN_FONT_SIZE} literali yok`, () => {
    const offenders: string[] = [];
    for (const rel of FLOOR_FILES) {
      const full = path.join(SRC_ROOT, rel);
      if (!fs.existsSync(full)) continue;
      fs.readFileSync(full, 'utf8')
        .split(/\r?\n/)
        .forEach((line, index) => {
          const match = /fontSize:\s*(\d+(?:\.\d+)?)/.exec(line);
          if (match && Number(match[1]) < MIN_FONT_SIZE) {
            offenders.push(`${rel}:${index + 1} -> ${match[1]}sp`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });
});

describe('yerlesim sabitleri', () => {
  it('okunur genislik 640, tablet tavan 980, tablet kisa kenar 600', () => {
    expect(layout.readableContentMaxWidth).toBe(640);
    expect(layout.tabletContentMaxWidth).toBe(980);
    expect(layout.tabletMinShortSide).toBe(600);
  });
});
