/* global __dirname */
/**
 * Sabit kırmızı (#EF4444 / #DC2626) METİN/İKON renkleri `colors.error` token'ına taşındı.
 *
 * Açık tema `#B91C1C`, koyu tema `#FCA5A5`: yüzeylerde ve kırmızı tonlu (rgba(239,68,68,α))
 * zeminlerde AA (4,5:1). Sabit #EF4444 açık yüzeylerde 3,4–3,8:1, #DC2626 koyu kartta 3,03:1 idi.
 */
import fs from 'fs';
import path from 'path';

import { darkColors, lightColors } from '../../contexts/ThemeContext';
import { MIN_TEXT_CONTRAST, compositeOver, contrastRatio } from '../../theme/contrast';

const ratio = (a: string, b: string): number => contrastRatio(a, b) ?? 0;

const modes = [
  ['açık', lightColors],
  ['koyu', darkColors],
] as const;

// Kırmızı tonlu zeminler: rgba(239, 68, 68, α) dolgu kullanımları (0.06 … 0.20; 0.25 yalnız kenarlık)
const RED_TINT_ALPHAS = [0.06, 0.08, 0.1, 0.12, 0.15, 0.2] as const;

describe('colors.error kırmızı metin/ikon tokenı', () => {
  describe.each(modes)('%s tema', (_label, colors) => {
    const surfaces = [
      ['background', colors.background],
      ['card', colors.card],
      ['surfaceContainer', colors.surfaceContainer],
      ['inputBackground', colors.inputBackground],
    ] as const;

    it.each(surfaces)('%s üzerinde >= 4,5:1', (_name, surface) => {
      expect(ratio(colors.error, surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it.each(RED_TINT_ALPHAS)('kırmızı ton alfa %s üzerinde >= 4,5:1 (tüm yüzeyler)', alpha => {
      for (const [, surface] of surfaces) {
        expect(
          ratio(colors.error, compositeOver('#EF4444', alpha, surface))
        ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      }
    });
  });

  it('eski sabitler açık/koyu yüzeyde AA altındaydı (gerekçe)', () => {
    expect(ratio('#EF4444', lightColors.surfaceContainer)).toBeLessThan(MIN_TEXT_CONTRAST);
    expect(ratio('#DC2626', darkColors.card)).toBeLessThan(MIN_TEXT_CONTRAST);
  });
});

const SRC = path.resolve(__dirname, '..', '..');

// Metin/ikon rengi olarak sabit kırmızı: `color: '#EF4444'`, `color="#DC2626"`, `color: '#FCA5A5'` ...
const RAW_RED_INK = /(?<![A-Za-z])color(?:=\{?|: )\s*['"]#(?:EF4444|DC2626|F87171|F44336)['"]/i;

// Bu dosyalarda kırmızı metin/ikon artık yalnız `colors.error` (veya isDark'a göre tema token'ı).
const MIGRATED_FILES = [
  'screens/SettingsScreen/components/LogoutButton.tsx',
  'screens/SettingsScreen/components/AccountDetailsModal.tsx',
  'screens/SettingsScreen/components/NotificationsSection.tsx',
  'screens/SettingsScreen/components/ProfileSection.tsx',
  'screens/SettingsScreen/components/AlarmDiagnosticCard.tsx',
  'components/settings/DevTestSection.tsx',
  'components/common/BatchMedicineImportModal.tsx',
  'components/common/EmergencySosModal.tsx',
  'components/common/SkipReasonModal.tsx',
  'components/medicalId/MedicalIdModal.tsx',
  'components/addMedicine/MedicinePhotoChip.tsx',
  'components/addMedicine/AdvancedSettingsSection.tsx',
  'screens/CaregiverScreen/components/CaregiverPatientDetailModal.tsx',
  'screens/CaregiverScreen/components/CaregiverPatientsList.tsx',
  'screens/CaregiverScreen/components/PendingInvitesList.tsx',
  'screens/DutyPharmacyScreen/components/PrescriptionCard.tsx',
  'screens/HomeScreen/components/Header.tsx',
  'screens/InteractionsScreen/components/AIClinicalShieldCard.tsx',
  'screens/NotificationCenterScreen/components/NotificationShieldCard.tsx',
  'screens/StatisticsScreen/components/MonthCalendarView.tsx',
  'screens/StatisticsScreen/components/VitalCorrelationCard.tsx',
];

// Bilerek sabit kalanlar: TEMADAN BAĞIMSIZ sabit açık zemin (#FEE2E2/#FEF2F2) ile eşli kırmızı (koyu
// temada colors.error açık zeminde okunmaz) veya metin olmayan dekoratif palet sabiti.
const FIXED_SURFACE_PAIRS: Record<string, number> = {
  'components/common/EmergencySosModal.tsx': 2, // #FEE2E2 rozet + #FEF2F2 siren düğmesi (metin ternary'de)
  'screens/CaregiverScreen/components/CaregiverPatientsList.tsx': 1, // izin hapı #FEE2E2
  'screens/CaregiverScreen/components/PendingInvitesList.tsx': 1, // iptal düğmesi #FEE2E2
  'screens/StatisticsScreen/components/VitalCorrelationCard.tsx': 1, // evre paleti (stage2 ayrıca token)
  'screens/SettingsScreen/components/NotificationsSection.tsx': 1, // ses seviyesi dekoratif ikon paleti
};

describe('kırmızı metin/ikon: sabit hex yok', () => {
  it.each(MIGRATED_FILES)('%s', file => {
    const source = fs.readFileSync(path.join(SRC, file), 'utf8');
    const offenders = source
      .split(/\r?\n/)
      .map((line, i) => ({ line, n: i + 1 }))
      .filter(({ line }) => RAW_RED_INK.test(line));
    expect(offenders.length).toBe(FIXED_SURFACE_PAIRS[file] ?? 0);
  });
});
