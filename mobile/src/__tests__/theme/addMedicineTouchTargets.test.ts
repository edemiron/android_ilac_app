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

// Seçim çipleri ve düğmeler ortak bileşenlerdir; 48dp tabanı onların stilinden gelir
// (common/Chip.touch ve common/ClinicalButton.baseButton: touchTargetSizes.test.ts kilitler).
const CHIP_USERS = [
  'components/addMedicine/FrequencySelector.tsx', // 1x-6x ve Özel
  'components/addMedicine/InstructionSelector.tsx',
  'components/addMedicine/ScheduleSelector.tsx', // takvim türü, günler, hazır aralık/döngü/bitiş
  'components/addMedicine/ColorPicker.tsx', // kategori
  'components/addMedicine/AdvancedSettingsSection.tsx', // titreşim deseni
  'components/addMedicine/StockSection.tsx', // stok birimi
  'components/addMedicine/ExpirySection.tsx', // SKT hatırlatma süresi
];
const BUTTON_USERS = [
  'components/addMedicine/FormButtons.tsx', // İptal / Kaydet
  'components/addMedicine/FrequencySelector.tsx', // özel sıklık sayfası
  'components/addMedicine/EReceteImportModal.tsx',
  'components/addMedicine/VoiceAddMedicineModal.tsx',
  'components/addMedicine/MedicineAddedCelebrationModal.tsx', // Harika, paylaş
  'components/addMedicine/ImagePickerSection.tsx',
  'screens/AddMedicineScreen/components/BasicInfoCard.tsx', // TİTCK bağlantısı
];

// [dosya, stil anahtarı]: elle kalan düğmeler gerçek kapta >= 48dp
const HEIGHT_TARGETS: [string, string][] = [
  ['components/addMedicine/ReminderTimes.tsx', 'addTimeChip'], // + Ekle
  ['components/addMedicine/ReminderTimes.tsx', 'editTimesTarget'], // Düzenle bağlantısı
];

describe('İlaç Ekle dokunma hedefleri >= 48dp (gerçek kap)', () => {
  it.each(HEIGHT_TARGETS)('%s → %s minHeight >= 48', (file, key) => {
    const height = numberOf(styleBlock(read(file), key), 'minHeight');
    expect(height).not.toBeNull();
    expect(height as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it.each(CHIP_USERS)('%s seçim çiplerini ortak Chip ile çizer', file => {
    expect(read(file)).toContain('<Chip');
  });

  it.each(BUTTON_USERS)('%s düğmeleri ortak ClinicalButton ile çizer', file => {
    expect(read(file)).toContain('<ClinicalButton');
  });

  it('ortak Chip ve ClinicalButton 48dp tabanını taşır', () => {
    const chip = numberOf(styleBlock(read('components/common/Chip.tsx'), 'touch'), 'minHeight');
    const button = numberOf(
      styleBlock(read('components/common/ClinicalButton.tsx'), 'baseButton'),
      'minHeight'
    );
    expect(chip as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    expect(button as number).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it.each([
    ['components/addMedicine/ColorPicker.tsx', 'colorTarget'], // renk noktası kabı
    ['components/addMedicine/MedicineNameInput.tsx', 'clearBtn'], // Yazıyı temizle
    ['components/addMedicine/StockSection.tsx', 'thresholdBtn'], // Uyarı eşiği +/-
    ['components/addMedicine/StockSection.tsx', 'stepBtn'], // Stok adedi -10/-1/+1/+10
    ['components/addMedicine/ExpirySection.tsx', 'clearButton'], // SKT temizle
    ['components/addMedicine/MedicinePhotoChip.tsx', 'removeBtn'], // Kutu fotoğrafını sil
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
