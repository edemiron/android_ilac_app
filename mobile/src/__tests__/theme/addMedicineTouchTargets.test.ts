/* global __dirname */
/**
 * İlaç Ekle ekranı ve Switch satırları: dokunma hedefi GERÇEK kap boyutuyla >= 48dp (hitSlop değil).
 * Emülatörde ölçülen eski değerler: günlük kullanım 48x46, Özel/talimat çipleri 45-46, '+ Ekle' 39,
 * kategori çipi 42, renk noktası 34x34, titreşim çipi 37, 'Yazıyı temizle' 28x40, eşik ± 32x32,
 * 'Harika' 46. Ayrıca Switch içeren satırlar `ToggleRow` ile tüm satırı dokunulabilir yapar.
 */
import fs from 'fs';
import path from 'path';

import { MIN_TOUCH_TARGET, TARGET_TOUCH_TARGET } from '../../theme/a11y';

const SRC = path.resolve(__dirname, '..', '..');

const read = (file: string): string =>
  fs.readFileSync(path.join(SRC, file), 'utf8').replace(/\r\n/g, '\n');

function styleBlock(source: string, key: string): string {
  const match = new RegExp(`\\n(\\s+)${key}: \\{\\n([\\s\\S]*?)\\n\\1\\},`).exec(source);
  if (!match) throw new Error(`stil bloğu bulunamadı: ${key}`);
  return match[2];
}

const TOKENS: Record<string, number> = {
  MIN_TOUCH_TARGET,
  TARGET_TOUCH_TARGET,
};

function numberOf(block: string, prop: string): number | null {
  const m = new RegExp(`${prop}:\\s*(\\w+)`).exec(block);
  if (!m) return null;
  if (m[1] in TOKENS) return TOKENS[m[1]];
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

// [dosya, stil anahtarı, hangi özellikler >= 48 olmalı]
const HEIGHT_TARGETS: [string, string][] = [
  ['components/addMedicine/FrequencySelector.tsx', 'frequencyButton'], // 1x-6x ve Özel
  ['components/addMedicine/InstructionSelector.tsx', 'instructionButton'],
  ['components/addMedicine/ReminderTimes.tsx', 'addTimeChip'], // + Ekle
  ['components/addMedicine/ColorPicker.tsx', 'categoryChip'],
  ['components/addMedicine/AdvancedSettingsSection.tsx', 'chip'], // titreşim çipleri
  ['components/addMedicine/MedicineAddedCelebrationModal.tsx', 'confirmBtn'], // Harika
  ['components/addMedicine/MedicineAddedCelebrationModal.tsx', 'shareBtn'],
];

describe('İlaç Ekle dokunma hedefleri >= 48dp (gerçek kap)', () => {
  it.each(HEIGHT_TARGETS)('%s → %s minHeight >= 48', (file, key) => {
    const height = numberOf(styleBlock(read(file), key), 'minHeight');
    expect(height).not.toBeNull();
    expect(height as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it('FrequencySelector: minWidth >= 48 (1x-6x)', () => {
    const width = numberOf(
      styleBlock(read('components/addMedicine/FrequencySelector.tsx'), 'frequencyButton'),
      'minWidth'
    );
    expect(width as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it.each([
    ['components/addMedicine/ColorPicker.tsx', 'colorTarget'], // renk noktası kabı
    ['components/addMedicine/MedicineNameInput.tsx', 'clearBtn'], // Yazıyı temizle
    ['components/addMedicine/StockSection.tsx', 'thresholdBtn'], // Uyarı eşiği +/-
  ])('%s → %s genişlik ve yükseklik >= 48', (file, key) => {
    const block = styleBlock(read(file), key);
    expect(numberOf(block, 'width') as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    expect(numberOf(block, 'height') as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it('renk noktası: görsel daire küçük kalır (34dp), kap 48dp', () => {
    const source = read('components/addMedicine/ColorPicker.tsx');
    expect(numberOf(styleBlock(source, 'colorButton'), 'width')).toBe(34);
    expect(source).toContain('style={styles.colorTarget}');
  });

  it("'Yazıyı temizle' yazı sığdırması: giriş sağ boşluğu temizle düğmesi kadar", () => {
    const padding = numberOf(
      styleBlock(read('components/addMedicine/MedicineNameInput.tsx'), 'inputWithClear'),
      'paddingRight'
    );
    expect(padding as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });
});

// Switch içeren satırlar: ham <Switch> yalnız ToggleRow/SettingRow içinde; ekranlar ToggleRow ya da
// SettingRow (rightElement) kullanır, böylece tüm satır dokunulabilir olur.
const TOGGLE_ROW_USERS = [
  'components/addMedicine/AdvancedSettingsSection.tsx',
  'components/addMedicine/StockSection.tsx',
  'components/common/BatchMedicineImportModal.tsx',
  'components/medicalId/MedicalIdModal.tsx',
  'screens/CaregiverScreen/components/CaregiverPermissionsModal.tsx',
  'screens/SecurityScreen/components/SecurityToggleCard.tsx',
  'screens/TtsSettingsScreen/components/TtsMainToggleCard.tsx',
  'screens/TtsSettingsScreen/components/TtsOptionsCard.tsx',
];

describe('Switch satırları: tüm satır dokunulabilir', () => {
  it.each(TOGGLE_ROW_USERS)('%s ham <Switch> yerine ToggleRow kullanır', file => {
    const source = read(file);
    expect(source).toContain('<ToggleRow');
    expect(source).not.toMatch(/<Switch[\s>]/);
  });

  it('SettingRow rightElement Switch satırını TogglePressable ile sarar', () => {
    const source = read('components/settings/SettingRow.tsx');
    expect(source).toContain('TogglePressable');
    expect(source).toContain('InertControl');
  });
});
