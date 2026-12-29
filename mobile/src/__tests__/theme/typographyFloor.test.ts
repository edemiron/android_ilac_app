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

import { MIN_FONT_SIZE, SENIOR_MIN_FONT_SIZE } from '../../theme/a11y';
import { pillboxType } from '../../theme/pillboxType';
import { layout } from '../../theme/tokens';

const SRC_ROOT = path.resolve(__dirname, '..', '..');

const FLOOR_FILES = [
  'components/common/ThemedText.tsx',
  'components/common/ClinicalButton.tsx',
  'components/common/ScreenHeader.tsx',
  'components/common/EmergencySosModal.tsx',
  'screens/PremiumScreen.tsx',
  'screens/HomeScreen/components/BoxButton.tsx',
  'screens/HomeScreen/components/BoxHeader.tsx',
  'screens/HomeScreen/components/DoseHero.tsx',
  'screens/HomeScreen/components/PillBox.tsx',
];

describe('tipografi tabani', () => {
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

describe('Bugün ekranı yazı ölçüsü', () => {
  const HOME_FILES = [
    'screens/HomeScreen.tsx',
    'screens/HomeScreen/components/BoxButton.tsx',
    'screens/HomeScreen/components/BoxHeader.tsx',
    'screens/HomeScreen/components/DayList.tsx',
    'screens/HomeScreen/components/DoseHero.tsx',
    'screens/HomeScreen/components/LowStockGroup.tsx',
    'screens/HomeScreen/components/NoticeStrip.tsx',
    'screens/HomeScreen/components/PillBox.tsx',
  ];

  it(`pillboxType(boyut, ...) çağrılarında boyut ${MIN_FONT_SIZE}sp altına inmez`, () => {
    const offenders: string[] = [];
    let calls = 0;
    for (const rel of HOME_FILES) {
      fs.readFileSync(path.join(SRC_ROOT, rel), 'utf8')
        .split(/\r?\n/)
        .forEach((line, index) => {
          for (const match of line.matchAll(/pillboxType\(\s*(\d+(?:\.\d+)?)/g)) {
            calls++;
            if (Number(match[1]) < MIN_FONT_SIZE)
              offenders.push(`${rel}:${index + 1} -> ${match[1]}`);
          }
        });
    }
    expect(calls).toBeGreaterThan(10);
    expect(offenders).toEqual([]);
  });

  it(`Kolay Modda en küçük yazı bile ${SENIOR_MIN_FONT_SIZE}sp ve satır yüksekliği taşmaz`, () => {
    for (const size of [14, 15, 16, 17, 19, 22, 54]) {
      const { fontSize = 0, lineHeight } = pillboxType(size, true);
      expect(fontSize).toBeGreaterThanOrEqual(SENIOR_MIN_FONT_SIZE);
      expect(fontSize).toBeGreaterThanOrEqual(pillboxType(size, false).fontSize ?? 0);
      expect(lineHeight).toBeGreaterThanOrEqual(fontSize);
    }
  });
});
