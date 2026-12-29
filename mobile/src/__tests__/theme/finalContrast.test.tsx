/**
 * Emülatör doğrulamasında (2026-12-20) ölçülen KALAN kontrast sorunlarının kilidi (fix13).
 *
 * - İlaç Ekle: saat çipleri (açık nane #4ECDC4 kendi tonlu zemini üstünde 1,78:1), form düğmeleri
 *   (seçili Tablet mavisi, pasif ikonlar 1,4-2,4:1), TİTCK bağlantısı (4,42:1).
 * - "Aktif" yeşil metinler (#10B981 açık zeminde 2,2-2,5:1) → colors.successText; amber → warningText.
 * - Takvim: hafta ve ay kutusunun işaretleri, kartta ve seçili günün zemininde.
 * Her kural WCAG AA (4,5:1) eşiğine karşı, GERÇEK tema renkleri ve görünen opak zeminlerle ölçülür.
 */
/* global __dirname */
import React from 'react';
import * as fs from 'fs';
import * as path from 'path';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  Platform: { OS: 'android' },
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: (s: unknown) => s,
    hairlineWidth: 1,
  },
}));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../components/common/WheelTimePickerModal', () => ({
  WheelTimePickerModal: () => null,
}));
// Ortak menü bileşenleri tema bağlamını okur: gerçek renkler, seçili temayla.
let mockIsDark = false;
jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return {
    ...actual,
    useTheme: () => ({
      colors: mockIsDark ? actual.darkColors : actual.lightColors,
      isDark: mockIsDark,
    }),
  };
});
jest.mock('../../hooks/useResponsiveLayout', () => ({
  useResponsiveLayout: () => ({ isTablet: false, fontSizeMultiplier: 1 }),
}));

import { darkColors, lightColors } from '../../contexts/ThemeContext';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { compositeOver, contrastRatio } from '../../theme/contrast';
import { getMenuColors } from '../../theme/menu';
import { MEDICINE_FORM_OPTIONS } from '../../utils/medicineForms';
import { ACCENT_LIST, derivePrimaryTokens } from '../../theme/palettes';
import { ReminderTimes } from '../../components/addMedicine/ReminderTimes';
import { DosageInput } from '../../components/addMedicine/DosageInput';
import type { DoseState } from '../../screens/HomeScreen/dayBox';
import { getStateLook } from '../../screens/HomeScreen/stateLook';

const AA = 4.5;
const THEMES: Array<[string, ThemeColors, boolean]> = [
  ['açık', lightColors as ThemeColors, false],
  ['koyu', darkColors as unknown as ThemeColors, true],
];

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const ratio = (a: string, b: string): number => contrastRatio(a, b) ?? 0;

describe.each(THEMES)('İlaç ekle saat çipleri (%s tema)', (_name, colors) => {
  // Çip artık ilaç renginden bağımsız: kırmızı ilaç rengi saatleri uyarı gibi gösteriyordu.
  it('saat ve sil ikonu çip zemininde AA', () => {
    const { getByText, getByLabelText } = render(
      <ReminderTimes
        previewTimes={[]}
        customTimes={['08:00']}
        useCustomTimes
        label="Saatler"
        wakeUpTime="07:00"
        sleepTime="23:00"
        timePickerState={{ showTimePicker: false, editingTimeIndex: null, tempTime: new Date() }}
        onEditTime={jest.fn()}
        onDeleteTime={jest.fn()}
        onAddTime={jest.fn()}
        onTimeChange={jest.fn()}
        onConfirmTime={jest.fn()}
        onCloseTimePicker={jest.fn()}
        onSwitchToManual={jest.fn()}
        colors={colors}
        language="tr"
      />
    );
    const menu = getMenuColors(colors);
    expect(getByLabelText('Saati sil 08:00')).toBeTruthy();
    expect(flat(getByText('08:00').props.style).color).toBe(menu.label);
    expect(ratio(menu.label, menu.tray)).toBeGreaterThanOrEqual(AA);
    expect(ratio(menu.icon, menu.tray)).toBeGreaterThanOrEqual(AA);
  });
});

// "Dolu Göz": form hücreleri tek vurgu rengini kullanır (öğe başına sabit hex yok).
describe.each(THEMES)('İlaç formu düğmeleri (%s tema)', (_name, colors, isDark) => {
  beforeEach(() => {
    mockIsDark = isDark;
  });

  it.each(MEDICINE_FORM_OPTIONS.map((form, i) => [form.value, form.labelTr, i] as const))(
    '%s seçili: etiket seçili zeminde, göz içindeki ikon dolgusunda, pasif ikonlar kartta AA',
    (value, label, index) => {
      const { getByText, UNSAFE_getAllByType } = render(
        <DosageInput
          dosageAmount="1"
          medicineForm={value}
          onAmountChange={jest.fn()}
          onFormChange={jest.fn()}
          label="Dozaj"
          colors={colors}
          language="tr"
        />
      );
      const icons = UNSAFE_getAllByType('Ionicons' as unknown as React.ComponentType);
      expect(icons).toHaveLength(MEDICINE_FORM_OPTIONS.length);

      const menu = getMenuColors(colors);
      const labelColor = flat(getByText(label).props.style).color as string;
      expect(ratio(labelColor, menu.selectedSurface)).toBeGreaterThanOrEqual(AA);
      // Seçili hücrenin ikonu dolu gözün içinde: grafik nesne eşiği 3:1 (WCAG 1.4.11), göz
      // dolgusuna karşı ölçülür. Palet türevi tam eşik menuContrast.test.ts'de.
      expect(ratio(icons[index].props.color, menu.eyeFill)).toBeGreaterThanOrEqual(3);

      icons.forEach((icon, i) => {
        if (i === index) return;
        expect(ratio(icon.props.color, menu.groupSurface)).toBeGreaterThanOrEqual(AA);
      });
    }
  );
});

// Hafta ve ay kutusunun işaretleri (`SlotMark`): grafik nesne eşiği 3:1 (WCAG 1.4.11), yazı 4,5:1.
describe.each(THEMES)('Takvim işaretleri (%s tema)', (_name, colors) => {
  const surfaces = [colors.card, getMenuColors(colors).selectedSurface];

  it.each<DoseState>([
    'taken',
    'missed',
    'skipped',
    'unmarked',
    'late',
    'now',
    'snoozed',
    'upcoming',
  ])('%s: işaret kartta ve seçili günün zemininde ayırt edilir, etiketi okunur', state => {
    const look = getStateLook(state, colors);
    for (const surface of surfaces) {
      expect(ratio(look.ink, surface)).toBeGreaterThanOrEqual(3);
    }
    expect(ratio(look.tagInk, look.tagSurface)).toBeGreaterThanOrEqual(AA);
  });

  it('dolu gözün ve kaçan gözün içindeki simge kendi zemininde ayırt edilir', () => {
    expect(ratio(colors.card, getStateLook('taken', colors).ink)).toBeGreaterThanOrEqual(3);
    const missed = getStateLook('missed', colors);
    expect(ratio(missed.ink, missed.tagSurface)).toBeGreaterThanOrEqual(3);
  });
});

describe("Durum metin token'ları: successText / warningText", () => {
  // Tonlu zeminler: rozet (%10-25 yeşil/amber) kart ve arka plan üstünde.
  const surfaceOf = (c: ThemeColors) => [c.background, c.card, c.surfaceContainerLow];

  it.each(THEMES)(
    '%s tema: successText/warningText yüzeylerde ve %18 tonlu zeminde AA',
    (_n, c) => {
      for (const s of surfaceOf(c)) {
        expect(ratio(c.successText, s)).toBeGreaterThanOrEqual(AA);
        expect(ratio(c.warningText, s)).toBeGreaterThanOrEqual(AA);
        expect(ratio(c.successText, compositeOver(c.success, 0.18, s))).toBeGreaterThanOrEqual(AA);
        expect(ratio(c.warningText, compositeOver(c.warning, 0.18, s))).toBeGreaterThanOrEqual(AA);
      }
    }
  );

  it('açık temada ham #10B981 / #F59E0B yüzeyde AA değildi (token zorunluluğunun gerekçesi)', () => {
    expect(ratio('#10B981', lightColors.card)).toBeLessThan(AA);
    expect(ratio('#F59E0B', lightColors.card)).toBeLessThan(AA);
  });

  it('Celebration "Aileye / Bakıcıya Bildir": successText #10B98115 zeminde AA (açık: 2,34:1 idi)', () => {
    for (const [, c] of THEMES) {
      const bg = compositeOver('#10B981', 0x15 / 255, c.card);
      expect(ratio(c.successText, bg)).toBeGreaterThanOrEqual(AA);
    }
    const lightBg = compositeOver('#10B981', 0x15 / 255, lightColors.card);
    expect(ratio('#10B981', lightBg)).toBeLessThan(AA);
  });
});

describe('Kaynak güvencesi: ham #10B981/#F59E0B yazı rengi geri gelmesin', () => {
  const read = (rel: string): string =>
    fs.readFileSync(path.join(__dirname, '../../', rel), 'utf8').replace(/\r\n/g, '\n');

  it.each([
    [
      'screens/TtsSettingsScreen/components/TtsMainToggleCard.tsx',
      /color: ttsEnabled \? '#10B981'/,
    ],
    ['components/settings/ProfileHeaderCard.tsx', /syncText, \{ color: colors\.success\b/],
    [
      'components/addMedicine/MedicineAddedCelebrationModal.tsx',
      /shareBtnText, \{ color: '#10B981'/,
    ],
    ['components/addMedicine/DosageInput.tsx', /opt\.color \+ '70'/],
  ])('%s', (file, forbidden) => {
    expect(read(file)).not.toMatch(forbidden);
  });

  it('TİTCK bağlantısı colors.primaryText kullanır (colors.primary #F1F5F9 üstünde 4,42:1 idi)', () => {
    const src = read('screens/AddMedicineScreen/components/BasicInfoCard.tsx');
    expect(src).toMatch(/titckButtonText,[\s\S]{0,40}colors\.primaryText/);
    // Gerçek tema: ThemeProvider primaryText'i palet türevi olarak (derivePrimaryTokens) üretir.
    for (const [, base, isDark] of THEMES) {
      for (const palette of ACCENT_LIST) {
        const t = derivePrimaryTokens(palette, isDark, base.textOnPrimary, base.surfaceContainer);
        expect(ratio(t.primaryText, base.background)).toBeGreaterThanOrEqual(AA);
        expect(ratio(t.primaryText, base.card)).toBeGreaterThanOrEqual(AA);
      }
    }
  });
});
