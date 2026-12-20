/* global __dirname */
/**
 * Dokunma hedefi kapısı (uiautomator ölçümü, font 1.0).
 *
 * Takvim okları/günleri, modal 'Kapat' düğmeleri, 'Pil Ayarını Aç', rapor/geri yükle düğmeleri,
 * tema/alarm süresi segmentleri, kür çipleri ve giriş metin bağlantıları 48dp altındaydı.
 * Her hedefin stil bloğu `MIN_TOUCH_TARGET` (48) tabanını TAŞIMALI: `minHeight`/`height`
 * (ve kapatma düğmelerinde `width`). hitSlop ebeveyn sınırında kırpıldığı için yeterli sayılmaz.
 */

import fs from 'fs';
import path from 'path';

import { MIN_TOUCH_TARGET } from '../../theme/a11y';

const SRC = path.resolve(__dirname, '..', '..');

/** `  key: {` ile başlayan stil bloğunun gövdesi (ilk girintili `},`e kadar). */
function styleBlock(source: string, key: string): string {
  // Windows'ta autocrlf ile CRLF gelen dosyalar için satır sonlarını normalle.
  const match = new RegExp(`\\n(\\s+)${key}: \\{\\n([\\s\\S]*?)\\n\\1\\},`).exec(
    source.replace(/\r\n/g, '\n')
  );
  if (!match) throw new Error(`stil bloğu bulunamadı: ${key}`);
  return match[2];
}

const HEIGHT_TOKEN = /(?:minHeight|height): MIN_TOUCH_TARGET/;
const WIDTH_TOKEN = /(?:minWidth|width): MIN_TOUCH_TARGET/;

interface Target {
  file: string;
  key: string;
  /** Genişlik de 48 olmalı (yalnız ikon düğmeleri). */
  square?: boolean;
}

const TARGETS: Target[] = [
  {
    file: 'screens/StatisticsScreen/components/MonthCalendarView.tsx',
    key: 'navButton',
    square: true,
  },
  { file: 'screens/StatisticsScreen/components/MonthCalendarView.tsx', key: 'dayCell' },
  { file: 'screens/StatisticsScreen/components/MonthCalendarView.tsx', key: 'emptyDayCell' },
  { file: 'components/medicalId/MedicalIdModal.tsx', key: 'closeButton', square: true },
  {
    file: 'screens/SettingsScreen/components/BatteryOptimizationModal.tsx',
    key: 'closeBtn',
    square: true,
  },
  { file: 'screens/PermissionsScreen/components/OEMShieldCard.tsx', key: 'stepButton' },
  {
    file: 'screens/SettingsScreen/components/BatteryOptimizationModal.tsx',
    key: 'stepActionBtn',
  },
  { file: 'screens/StatisticsScreen/components/DoctorReportCard.tsx', key: 'exportBtn' },
  { file: 'screens/StatisticsScreen/components/DoctorReportCard.tsx', key: 'whatsappBtn' },
  { file: 'screens/PremiumScreen/components/PremiumActionButtons.tsx', key: 'restoreButton' },
  { file: 'components/settings/AppearanceSection.tsx', key: 'segmentButton' },
  { file: 'screens/SettingsScreen/components/AlarmDiagnosticCard.tsx', key: 'durationChip' },
  { file: 'components/addMedicine/ScheduleSelector.tsx', key: 'endDateChip' },
  { file: 'components/addMedicine/ScheduleSelector.tsx', key: 'presetChip' },
  { file: 'components/addMedicine/ScheduleSelector.tsx', key: 'cycleChip' },
  { file: 'components/addMedicine/ScheduleSelector.tsx', key: 'dayChip' },
  { file: 'components/addMedicine/ScheduleSelector.tsx', key: 'typeButton' },
  { file: 'screens/LoginScreen.tsx', key: 'forgotPasswordButton' },
  { file: 'screens/LoginScreen.tsx', key: 'registerButton' },
];

describe('48dp dokunma hedefi tabanı', () => {
  it('taban 48dp', () => {
    expect(MIN_TOUCH_TARGET).toBe(48);
  });

  it.each(TARGETS)('$file → $key yüksekliği MIN_TOUCH_TARGET', ({ file, key, square }) => {
    const source = fs.readFileSync(path.join(SRC, file), 'utf8');
    const block = styleBlock(source, key);
    expect(block).toMatch(HEIGHT_TOKEN);
    if (square) expect(block).toMatch(WIDTH_TOKEN);
  });

  it('görünen daire 32dp kalır: kapatma/ok düğmelerinin iç dairesi ayrı kutu', () => {
    const calendar = fs.readFileSync(
      path.join(SRC, 'screens/StatisticsScreen/components/MonthCalendarView.tsx'),
      'utf8'
    );
    expect(styleBlock(calendar, 'navButtonCircle')).toMatch(/width: 32/);
  });

  it('Giriş metin bağlantıları hitSlop yerine gerçek kutu kullanır', () => {
    const login = fs.readFileSync(path.join(SRC, 'screens/LoginScreen.tsx'), 'utf8');
    expect(login).not.toMatch(/hitSlop/);
  });
});
