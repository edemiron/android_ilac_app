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

import { MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET, TARGET_TOUCH_TARGET } from '../../theme/a11y';
import { MENU } from '../../theme/menu';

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

/** MENU.row.* değerlerinin 48'in altına inmediği aşağıda ayrıca denetlenir. */
const HEIGHT_TOKEN =
  /(?:minHeight|height): (?:MIN_TOUCH_TARGET|TARGET_TOUCH_TARGET|MENU\.row\.\w+)/;
const WIDTH_TOKEN = /(?:minWidth|width): MIN_TOUCH_TARGET/;

interface Target {
  file: string;
  key: string;
  /** Genişlik de 48 olmalı (yalnız ikon düğmeleri). */
  square?: boolean;
}

const TARGETS: Target[] = [
  { file: 'screens/StatisticsScreen/components/MonthCalendarView.tsx', key: 'dayCell' },
  { file: 'screens/StatisticsScreen/components/MonthCalendarView.tsx', key: 'emptyDayCell' },
  { file: 'components/settings/ProfileHeaderCard.tsx', key: 'planBadgeTarget' },
  { file: 'components/common/ModalSheet.tsx', key: 'closeButton', square: true },
  { file: 'components/common/ActionSheetMenu.tsx', key: 'action' },
  // ConfirmDialog ve tüm menü düğmeleri bu bileşeni kullanır
  { file: 'components/common/ClinicalButton.tsx', key: 'baseButton' },
  { file: 'components/common/OptionRow.tsx', key: 'row' },
  { file: 'components/common/SegmentTabs.tsx', key: 'slice' },
  { file: 'components/common/Chip.tsx', key: 'touch' },
  { file: 'components/common/HeaderIconButton.tsx', key: 'touch', square: true },
  { file: 'components/settings/SettingRow.tsx', key: 'row' },
  { file: 'screens/LoginScreen.tsx', key: 'forgotPasswordButton' },
  { file: 'screens/LoginScreen.tsx', key: 'registerButton' },
  // K3 — diğer ekranlar
  { file: 'screens/SettingsScreen/components/NotificationsSection.tsx', key: 'previewButton' },
  { file: 'components/common/OnboardingControls.tsx', key: 'skipBtn' },
  {
    file: 'screens/SettingsScreen/components/AccountDetailsModal.tsx',
    key: 'iconAction',
    square: true,
  },
  // H1 — küçük ikon/eylem düğmeleri (görsel ikon küçük kalır, dokunma kutusu 48)
  { file: 'components/settings/ProfileHeaderCard.tsx', key: 'editBadge', square: true },
];

describe('48dp dokunma hedefi tabanı', () => {
  it('taban 48dp', () => {
    expect(MIN_TOUCH_TARGET).toBe(48);
    expect(TARGET_TOUCH_TARGET).toBe(48);
    expect(Math.min(...Object.values(MENU.row))).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it.each(TARGETS)('$file → $key yüksekliği MIN_TOUCH_TARGET', ({ file, key, square }) => {
    const source = fs.readFileSync(path.join(SRC, file), 'utf8');
    const block = styleBlock(source, key);
    expect(block).toMatch(HEIGHT_TOKEN);
    if (square) expect(block).toMatch(WIDTH_TOKEN);
  });

  it('takvim okları ortak HeaderIconButton, rapor/geri yükle/dozları gör düğmeleri ClinicalButton', () => {
    // 48dp tabanı ortak bileşenlerden gelir (yukarıda HeaderIconButton.touch ve ClinicalButton.baseButton).
    for (const [file, component] of [
      ['screens/StatisticsScreen/components/MonthCalendarView.tsx', 'HeaderIconButton'],
      ['screens/StatisticsScreen/components/MonthCalendarView.tsx', 'ClinicalButton'],
      ['screens/StatisticsScreen/components/DoctorReportCard.tsx', 'ClinicalButton'],
      ['screens/PremiumScreen/components/PremiumActionButtons.tsx', 'ClinicalButton'],
      // Reçete kartının düzenle/sil ikon düğmeleri ve eczaneden al düğmesi
      ['screens/DutyPharmacyScreen/components/PrescriptionCard.tsx', 'HeaderIconButton'],
      ['screens/DutyPharmacyScreen/components/PrescriptionCard.tsx', 'ClinicalButton'],
      ['screens/MedicinesScreen/components/SelectionActionBar.tsx', 'ClinicalButton'],
      ['screens/MedicinesScreen/components/MedicineEmptyState.tsx', 'ClinicalButton'],
    ]) {
      expect(fs.readFileSync(path.join(SRC, file), 'utf8')).toMatch(`<${component}`);
    }
  });

  it('Kolay Mod "Sesli dinle" düğmesi SENIOR_TOUCH_TARGET (56) tabanını taşır', () => {
    const source = fs.readFileSync(
      path.join(SRC, 'screens/HomeScreen/components/DoseHero.tsx'),
      'utf8'
    );
    expect(source).toMatch(/listenSize = senior \? SENIOR_TOUCH_TARGET : MIN_TOUCH_TARGET/);
    expect(source).toMatch(/width: listenSize, height: listenSize/);
    expect(SENIOR_TOUCH_TARGET).toBe(56);
  });

  it('Bugün başlığının bildirim ve SOS düğmeleri 48dp, Kolay Modda 56dp tabanını taşır', () => {
    const source = fs.readFileSync(
      path.join(SRC, 'screens/HomeScreen/components/BoxHeader.tsx'),
      'utf8'
    );
    expect(source).toMatch(/buttonSize = senior \? SENIOR_TOUCH_TARGET : MIN_TOUCH_TARGET/);
    // İkisi de `buttonSize` ile ölçülür: bildirim düğmesi kare, SOS genişliği yazısından gelir.
    expect(source.match(/minHeight: buttonSize/g)).toHaveLength(2);
    expect(source).toMatch(/width: buttonSize/);
  });

  it('Kutu düğmeleri (Aldım, Ertele, Atla) 48dp, Kolay Modda 56dp tabanından küçük değildir', () => {
    const source = fs.readFileSync(
      path.join(SRC, 'screens/HomeScreen/components/BoxButton.tsx'),
      'utf8'
    );
    const minHeight = (key: string) =>
      Number(/minHeight: (\d+)/.exec(styleBlock(source, key))?.[1]);
    for (const key of ['take', 'outline']) {
      expect(minHeight(key)).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    }
    for (const key of ['takeSenior', 'outlineSenior']) {
      expect(minHeight(key)).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    }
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
