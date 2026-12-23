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

import { MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET } from '../../theme/a11y';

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
  { file: 'components/medicalId/MedicalIdModal.tsx', key: 'bloodOption', square: true },
  { file: 'components/settings/ProfileHeaderCard.tsx', key: 'planBadgeTarget' },
  { file: 'components/common/ModalSheet.tsx', key: 'closeButton', square: true },
  { file: 'components/common/ActionSheetMenu.tsx', key: 'action' },
  { file: 'components/common/ConfirmDialog.tsx', key: 'button' },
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
  // K3 — diğer ekranlar
  { file: 'screens/SecurityScreen/components/AutoLockCard.tsx', key: 'segmentButton' },
  { file: 'screens/SettingsScreen/components/NotificationsSection.tsx', key: 'previewButton' },
  { file: 'screens/TtsSettingsScreen/components/TtsHeader.tsx', key: 'backButton', square: true },
  { file: 'components/medicalId/MedicalIdModal.tsx', key: 'editButton' },
  { file: 'screens/SettingsScreen/components/BatteryOptimizationModal.tsx', key: 'testButton' },
  { file: 'screens/SettingsScreen/components/BatteryOptimizationModal.tsx', key: 'closeFooterBtn' },
  { file: 'screens/SettingsScreen/components/AlarmDiagnosticCard.tsx', key: 'testButton' },
  { file: 'screens/StatisticsScreen/components/VitalCorrelationCard.tsx', key: 'addBtn' },
  { file: 'screens/StatisticsScreen/components/MonthCalendarView.tsx', key: 'inspectButton' },
  { file: 'screens/PermissionsScreen/components/PermissionItemRow.tsx', key: 'permissionButton' },
  { file: 'screens/PermissionsScreen/components/PermissionsActionButtons.tsx', key: 'skipButton' },
  { file: 'components/common/OnboardingControls.tsx', key: 'skipBtn' },
  { file: 'screens/MedicinesScreen/components/MedicineEmptyState.tsx', key: 'addButton' },
  { file: 'screens/SettingsScreen/components/LogoutButton.tsx', key: 'logoutButton' },
  // H1 — küçük ikon/eylem düğmeleri (görsel ikon küçük kalır, dokunma kutusu 48)
  { file: 'components/settings/ProfileHeaderCard.tsx', key: 'editBadge', square: true },
  { file: 'components/settings/CaregiverSection.tsx', key: 'removeBtn' },
  {
    file: 'screens/DutyPharmacyScreen/components/PrescriptionCard.tsx',
    key: 'iconBtn',
    square: true,
  },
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

  it('Kolay Mod "Sesli Dinle" düğmesi SENIOR_TOUCH_TARGET (56) tabanını taşır', () => {
    const source = fs.readFileSync(
      path.join(SRC, 'screens/HomeScreen/components/SeniorHomeView.tsx'),
      'utf8'
    );
    expect(styleBlock(source, 'voiceButton')).toMatch(/minHeight: SENIOR_TOUCH_TARGET/);
    expect(SENIOR_TOUCH_TARGET).toBe(56);
  });

  it('TTS geri düğmesinin görünen dairesi 42dp kalır (dokunma kutusu ayrı)', () => {
    const header = fs.readFileSync(
      path.join(SRC, 'screens/TtsSettingsScreen/components/TtsHeader.tsx'),
      'utf8'
    );
    expect(styleBlock(header, 'backButtonCircle')).toMatch(/width: 42/);
    expect(header).not.toMatch(/hitSlop/);
  });

  it('profil düzenle rozetinin görünen dairesi 26dp kalır (dokunma kutusu ayrı)', () => {
    const source = fs.readFileSync(
      path.join(SRC, 'components/settings/ProfileHeaderCard.tsx'),
      'utf8'
    );
    expect(styleBlock(source, 'editBadgeCircle')).toMatch(/width: 26/);
    expect(source).not.toMatch(/hitSlop/);
  });

  it('ikon düğmeleri erişilebilirlik etiketi taşır', () => {
    const cases: Array<[string, RegExp]> = [
      [
        'components/settings/ProfileHeaderCard.tsx',
        /accessibilityLabel=\{language === 'tr' \? 'Profili Düzenle'/,
      ],
      [
        'components/settings/CaregiverSection.tsx',
        /accessibilityLabel=\{\s*tr \? `\$\{displayName\} bakıcısını kaldır`/,
      ],
      [
        'screens/DutyPharmacyScreen/components/PrescriptionCard.tsx',
        /accessibilityLabel="Reçeteyi sil"/,
      ],
      [
        'screens/DutyPharmacyScreen/components/PrescriptionCard.tsx',
        /accessibilityLabel="Reçeteyi düzenle"/,
      ],
    ];
    for (const [file, pattern] of cases) {
      expect(fs.readFileSync(path.join(SRC, file), 'utf8')).toMatch(pattern);
    }
  });

  it('Giriş metin bağlantıları hitSlop yerine gerçek kutu kullanır', () => {
    const login = fs.readFileSync(path.join(SRC, 'screens/LoginScreen.tsx'), 'utf8');
    expect(login).not.toMatch(/hitSlop/);
  });
});
