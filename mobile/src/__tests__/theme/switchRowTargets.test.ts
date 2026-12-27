/* global __dirname */
/**
 * Native Switch (46x27dp) satır/kap yüksekliği: Switch'i büyütmek yerine satırın kendisi
 * `MIN_TOUCH_TARGET` (48dp) tabanını taşır (`minHeight`; token veya >= 48 sayı).
 */
import fs from 'fs';
import path from 'path';

import { MIN_TOUCH_TARGET } from '../../theme/a11y';
import { MENU } from '../../theme/menu';

const SRC = path.resolve(__dirname, '..', '..');

function styleBlock(source: string, key: string): string {
  const match = new RegExp(`\\n(\\s+)${key}: \\{\\n([\\s\\S]*?)\\n\\1\\},`).exec(
    source.replace(/\r\n/g, '\n')
  );
  if (!match) throw new Error(`stil bloğu bulunamadı: ${key}`);
  return match[2];
}

function minHeightOf(block: string): number | null {
  const m = /minHeight:\s*(MIN_TOUCH_TARGET|MENU\.row\.(\w+)|\d+)/.exec(block);
  if (!m) return null;
  if (m[1] === 'MIN_TOUCH_TARGET') return MIN_TOUCH_TARGET;
  if (m[2]) return MENU.row[m[2] as keyof typeof MENU.row];
  return Number(m[1]);
}

// Switch'i DOĞRUDAN barındıran (veya SettingRow ile saran) satır/kap stilleri.
// SettingRow.row (MENU.row.list) touchTargetSizes.test.ts içinde denetlenir.
const SWITCH_ROWS: { file: string; key: string }[] = [
  { file: 'components/addMedicine/StockSection.tsx', key: 'header' },
  { file: 'components/common/BatchMedicineImportModal.tsx', key: 'criticalRow' },
  { file: 'components/medicalId/MedicalIdModal.tsx', key: 'switchRow' },
  { file: 'screens/SecurityScreen/components/SecurityToggleCard.tsx', key: 'row' },
  { file: 'screens/TtsSettingsScreen/components/TtsMainToggleCard.tsx', key: 'cardHeader' },
  { file: 'screens/TtsSettingsScreen/components/TtsOptionsCard.tsx', key: 'optionRow' },
];

describe('Switch satırları >= 48dp', () => {
  it.each(SWITCH_ROWS)('$file → $key', ({ file, key }) => {
    const source = fs.readFileSync(path.join(SRC, file), 'utf8');
    const height = minHeightOf(styleBlock(source, key));
    expect(height).not.toBeNull();
    expect(height as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });
});

// Elle minHeight gerektirmeyen, yapısı gereği >= 48dp olan satırlar (belgeli):
//  - AdvancedSettingsSection.settingRow: padding 16 x2 + Switch 27 = 59dp
//  - CaregiverPermissionsModal.permRow: minHeight MENU.row.list (64dp)
describe('yapısı gereği >= 48dp olan Switch satırları', () => {
  it('AdvancedSettingsSection.settingRow: padding 16 (üst+alt 32) + 27 >= 48', () => {
    const source = fs.readFileSync(
      path.join(SRC, 'components/addMedicine/AdvancedSettingsSection.tsx'),
      'utf8'
    );
    const block = styleBlock(source, 'settingRow');
    const padding = Number(/\n?\s*padding:\s*(\d+)/.exec(block)?.[1]);
    expect(padding * 2 + 27).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it('CaregiverPermissionsModal.permRow: minHeight MENU.row.list >= 48', () => {
    const source = fs.readFileSync(
      path.join(SRC, 'screens/CaregiverScreen/components/CaregiverPermissionsModal.tsx'),
      'utf8'
    );
    expect(styleBlock(source, 'permRow')).toContain('minHeight: MENU.row.list');
    expect(MENU.row.list).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });
});
