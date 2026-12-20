/**
 * Emülatör doğrulamasında (2026-12-20) ölçülen KALAN kontrast sorunlarının kilidi (fix13).
 *
 * - İlaç Ekle: saat çipleri (açık nane #4ECDC4 kendi tonlu zemini üstünde 1,78:1), form düğmeleri
 *   (seçili Tablet mavisi, pasif ikonlar 1,4-2,4:1), TİTCK bağlantısı (4,42:1).
 * - "Aktif" yeşil metinler (#10B981 açık zeminde 2,2-2,5:1) → colors.successText; amber → warningText.
 * - Takvim: doz şeridi (seçili gün sütununda 'PAZ' 4,27 / '0/3' 4,08 koyuda), WhatsApp özeti (3,0:1),
 *   Vital rozetleri ('Ölçüm Yok' 3,06).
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
jest.mock('../../hooks/useResponsiveLayout', () => ({
  useResponsiveLayout: () => ({ isTablet: false, fontSizeMultiplier: 1 }),
}));

import { darkColors, lightColors } from '../../contexts/ThemeContext';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { compositeOver, contrastRatio } from '../../theme/contrast';
import { ACCENT_LIST, derivePrimaryTokens } from '../../theme/palettes';
import { hexAlpha, inkOnComposite, inkOnTint } from '../../theme/primaryTint';
import { ReminderTimes } from '../../components/addMedicine/ReminderTimes';
import { DosageInput } from '../../components/addMedicine/DosageInput';
import { WeeklyDoseTracker } from '../../screens/StatisticsScreen/components/WeeklyDoseTracker';
import { DoctorReportCard } from '../../screens/StatisticsScreen/components/DoctorReportCard';
import type { DailyStatItem } from '../../screens/StatisticsScreen/hooks/useStatisticsController';

const AA = 4.5;
const THEMES: Array<[string, ThemeColors, boolean]> = [
  ['açık', lightColors as ThemeColors, false],
  ['koyu', darkColors as unknown as ThemeColors, true],
];

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const ratio = (a: string, b: string): number => contrastRatio(a, b) ?? 0;

describe('inkOnComposite / inkOnTint', () => {
  it('açık nane #4ECDC4 kendi %12,5 tonu üstünde 1,78:1 idi; türetilen yazı AA', () => {
    const tintBg = compositeOver('#4ECDC4', hexAlpha('20'), '#FFFFFF');
    expect(ratio('#4ECDC4', tintBg)).toBeLessThan(2);
    const ink = inkOnTint('#4ECDC4', hexAlpha('20'), '#FFFFFF');
    expect(ratio(ink, tintBg)).toBeGreaterThanOrEqual(AA);
  });

  it('yazı TÜM (aynı temadaki) yüzeylerde okunur', () => {
    const surfaces = ['#FFFFFF', '#F1F5F9'];
    const ink = inkOnTint('#3B82F6', 0.125, ...surfaces);
    for (const s of surfaces) {
      expect(ratio(ink, compositeOver('#3B82F6', 0.125, s))).toBeGreaterThanOrEqual(AA);
    }
  });

  it('zaten yeterli renk aynen döner; ton ile yazı farklı olabilir', () => {
    expect(inkOnTint('#0F172A', 0.1, '#FFFFFF')).toBe('#0F172A');
    const ink = inkOnComposite('#CBD5E1', '#94A3B8', 0.15, '#1E293B');
    expect(ratio(ink, compositeOver('#94A3B8', 0.15, '#1E293B'))).toBeGreaterThanOrEqual(AA);
  });
});

describe.each(THEMES)('İlaç Ekle saat çipleri (%s tema)', (_name, colors) => {
  // Kullanıcının seçebileceği ilaç renkleri (parlak nane dahil).
  it.each(['#4ECDC4', '#0D9488', '#FFD166', '#EF476F', '#3B82F6'])(
    'selectedColor %s: çip metni ve ✕ görünen zeminde AA',
    selectedColor => {
      const { getByText } = render(
        <ReminderTimes
          previewTimes={[]}
          customTimes={['08:00']}
          useCustomTimes
          label="Saatler"
          selectedColor={selectedColor}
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
      const text = flat(getByText('08:00').props.style).color as string;
      const cross = flat(getByText('✕', { includeHiddenElements: true }).props.style)
        .color as string;
      for (const surface of [colors.background, colors.card]) {
        const chipBg = compositeOver(selectedColor, hexAlpha('20'), surface);
        const crossBg = compositeOver(selectedColor, hexAlpha('30'), chipBg);
        expect(ratio(text, chipBg)).toBeGreaterThanOrEqual(AA);
        expect(ratio(cross, crossBg)).toBeGreaterThanOrEqual(AA);
      }
    }
  );
});

// DosageInput.FORM_OPTIONS ile aynı sıra/renkler (kaynağı dışa açık değil).
const FORM_COLORS = [
  '#3B82F6',
  '#8B5CF6',
  '#06B6D4',
  '#10B981',
  '#F43F5E',
  '#EC4899',
  '#14B8A6',
  '#6366F1',
  '#F59E0B',
];
const FORM_LABELS = [
  'Tablet',
  'Kapsül',
  'Şurup',
  'Damla',
  'İğne',
  'Krem',
  'Sprey',
  'İnhaler',
  'Diğer',
];
const FORM_VALUES = [
  'tablet',
  'capsule',
  'syrup',
  'drops',
  'injection',
  'cream',
  'spray',
  'inhaler',
  'other',
] as const;

describe.each(THEMES)('İlaç formu düğmeleri (%s tema)', (_name, colors) => {
  it.each(FORM_VALUES.map((v, i) => [v, i] as const))(
    '%s seçili: seçili metin/ikon tonlu zeminde, pasif ikonlar kartta AA',
    (value, index) => {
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
      const icons = UNSAFE_getAllByType('MaterialCommunityIcons' as unknown as React.ComponentType);
      expect(icons).toHaveLength(9);

      const activeBg = compositeOver(FORM_COLORS[index], hexAlpha('18'), colors.card);
      const labelColor = flat(getByText(FORM_LABELS[index]).props.style).color as string;
      expect(ratio(labelColor, activeBg)).toBeGreaterThanOrEqual(AA);
      expect(ratio(icons[index].props.color, activeBg)).toBeGreaterThanOrEqual(AA);

      icons.forEach((icon, i) => {
        if (i === index) return;
        // Pasif düğme zemini saydam: ikon doğrudan kart üstünde.
        expect(ratio(icon.props.color, colors.card)).toBeGreaterThanOrEqual(AA);
      });
    }
  );
});

describe.each(THEMES)('Takvim doz şeridi (%s tema)', (_name, colors, isDark) => {
  const makeDay = (offset: number, taken: number, total: number, pending = 0): DailyStatItem =>
    ({
      date: new Date(2026, 11, 14 + offset, 12, 0, 0),
      taken,
      skipped: 0,
      missed: total - taken,
      total,
      hasData: total > 0,
      adherenceRate: total === 0 ? 0 : Math.round((taken / total) * 100),
      pending,
    }) as DailyStatItem;

  it('seçili (son) gün sütununda gün adı ve kapsül yazısı hem kartta hem seçili zeminde AA', () => {
    // Her durum bir günde: tam, kısmi, sıfır, nötr(Yok), bekleyen.
    const stats = [
      makeDay(0, 3, 3),
      makeDay(1, 1, 3),
      makeDay(2, 0, 3),
      makeDay(3, 0, 0),
      makeDay(4, 0, 0, 3),
      makeDay(5, 2, 2),
      makeDay(6, 0, 3), // son gün = varsayılan seçili: 'PAZ' + '0/3'
    ];
    const { getByText, getAllByText } = render(
      <WeeklyDoseTracker dailyStats={stats} colors={colors} isDark={isDark} language="tr" />
    );
    const selectedBg = compositeOver(
      isDark ? '#FFFFFF' : '#000000',
      isDark ? 0.1 : 0.04,
      colors.card
    );
    const surfaces = [colors.card, selectedBg];
    const tints = isDark
      ? { full: ['#34D399', 0.25], partial: ['#FBBF24', 0.25], zero: ['#F87171', 0.25] }
      : { full: ['#10B981', 0.15], partial: ['#F59E0B', 0.15], zero: ['#EF4444', 0.15] };

    const check = (text: string, [tint, alpha]: (string | number)[], idx = 0) => {
      const color = flat(getAllByText(text)[idx].props.style).color as string;
      for (const s of surfaces) {
        expect(
          ratio(color, compositeOver(tint as string, alpha as number, s))
        ).toBeGreaterThanOrEqual(AA);
      }
    };
    check('3/3', tints.full);
    check('1/3', tints.partial);
    check('0/3', tints.zero, 0);
    check('0/3', tints.zero, 1);
    const neutral = flat(getByText('Yok').props.style).color as string;
    for (const s of surfaces) {
      expect(
        ratio(neutral, compositeOver('#94A3B8', isDark ? 0.15 : 0.1, s))
      ).toBeGreaterThanOrEqual(AA);
    }

    // Seçili günün adı (Paz): isim seçili sütun zemininde.
    const names = getAllByText(/^(Paz|Pzt|Sal|Çar|Per|Cum|Cmt)$/);
    const selectedName = names[names.length - 1];
    const nameColor = flat(selectedName.props.style).color as string;
    expect(ratio(nameColor, selectedBg)).toBeGreaterThanOrEqual(AA);
    expect(ratio(nameColor, colors.card)).toBeGreaterThanOrEqual(AA);
  });
});

describe.each(THEMES)('WhatsApp özeti düğmesi (%s tema)', (_name, colors, isDark) => {
  it('yazı ve ikon düğme zemininde AA', () => {
    const { getByText, UNSAFE_getAllByType } = render(
      <DoctorReportCard
        onShowPDFOptions={jest.fn()}
        onShareWhatsApp={jest.fn()}
        isGeneratingPDF={false}
        colors={colors}
        isDark={isDark}
        language="tr"
      />
    );
    const bg = isDark ? compositeOver('#22C55E', 0.15, colors.card) : '#DCFCE7';
    const color = flat(getByText('WhatsApp Özeti').props.style).color as string;
    expect(ratio(color, bg)).toBeGreaterThanOrEqual(AA);
    const whatsapp = UNSAFE_getAllByType('Ionicons' as unknown as React.ComponentType).find(
      i => i.props.name === 'logo-whatsapp'
    );
    expect(ratio(whatsapp?.props.color, bg)).toBeGreaterThanOrEqual(AA);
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
      const bg = compositeOver('#10B981', hexAlpha('15'), c.card);
      expect(ratio(c.successText, bg)).toBeGreaterThanOrEqual(AA);
    }
    const lightBg = compositeOver('#10B981', hexAlpha('15'), lightColors.card);
    expect(ratio('#10B981', lightBg)).toBeLessThan(AA);
  });

  it('Takvim açık tema sabitleri: mavi #0369A1 #EFF6FF üstünde, koyu amber #92400E #FEF3C7 üstünde', () => {
    expect(ratio('#0369A1', '#EFF6FF')).toBeGreaterThanOrEqual(AA);
    expect(ratio('#92400E', '#FEF3C7')).toBeGreaterThanOrEqual(AA);
    expect(ratio('#047857', '#ECFDF5')).toBeGreaterThanOrEqual(AA);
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
