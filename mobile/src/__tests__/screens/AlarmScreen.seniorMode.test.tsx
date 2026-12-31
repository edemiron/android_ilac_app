/**
 * Alarm ekrani Kolay Mod (P1-10 ikinci adim).
 *
 * "KAPALI" bloklari KARAKTERIZASYON testidir: Kolay Mod eklenmeden once
 * bugunku stil degerleriyle yazildi ve degistirilmeden yesil kalmak
 * ZORUNDA. Bir "kapali" testi duzenlenmek zorunda kaliyorsa bu bir
 * regresyondur; duzeltilecek olan kod, test degil.
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { contrastRatio, MIN_TEXT_CONTRAST, pickOnColor } from '../../theme/contrast';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  Image: 'Image',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  Animated: { View: 'Animated.View' },
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));
jest.mock('../../utils/clinicalSafetyEngine', () => ({
  detectFoodInteractions: () => [],
  FOOD_INTERACTION_DETAILS: {},
}));

jest.mock('../../screens/AlarmScreen/hooks/useAlarmController', () => ({
  useAlarmController: jest.fn(),
}));
jest.mock('../../screens/AlarmScreen/hooks/useLockScreenConcealment', () => ({
  useLockScreenConcealment: jest.fn(),
}));
jest.mock('../../screens/AlarmScreen/hooks/useOpenAlarmRecord', () => ({
  useOpenAlarmRecord: jest.fn(),
}));
jest.mock('../../utils/notifications/content', () => ({ HIDDEN_MEDICINE_NAME: '***' }));
jest.mock('../../components/common/SkipReasonModal', () => ({
  SkipReasonModal: 'SkipReasonModal',
}));
jest.mock('../../components/common/MissedDoseTriageModal', () => ({
  MissedDoseTriageModal: 'MissedDoseTriageModal',
}));

import { AlarmMedicineNotFound } from '../../screens/AlarmScreen';
import { AlarmActionButtons } from '../../screens/AlarmScreen/components/AlarmActionButtons';
import { AlarmMedicineCard } from '../../screens/AlarmScreen/components/AlarmMedicineCard';
import { useSeniorMode } from '../../hooks/useSeniorMode';
import { SENIOR_MIN_FONT_SIZE, SENIOR_TOUCH_TARGET } from '../../theme/a11y';
import type { Medicine } from '../../types';

const mockUseSeniorMode = useSeniorMode as jest.Mock;

type Flat = Record<string, unknown> & { minHeight?: number; fontSize?: number };

/** Stil dizisini (ic ice, false/null dahil) tek nesneye indirger. */
function flat(style: unknown): Flat {
  const items = (Array.isArray(style) ? style : [style]).flat(Infinity).filter(Boolean);
  return Object.assign({}, ...items) as Flat;
}

// --- Bugunku (Kolay Mod oncesi) stil degerleri: literal ---------------------
const TAKE_BUTTON = {
  backgroundColor: '#FFFFFF',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: 20,
  borderRadius: 16,
  marginBottom: 16,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.2,
  shadowRadius: 8,
  elevation: 6,
};
const TAKE_TEXT = { fontSize: 22, fontWeight: 'bold', color: '#1A1A2E' };
// Tasarim duzeltmesi (alarm kontrasti): ikincil eylemler opak koyu yuzeye tasindi;
// asagidaki renk literalleri bilincli olarak guncellendi (bkz. a11y.test.ts oranlari).
const SNOOZE_BUTTON = {
  backgroundColor: '#1A1A2E',
  paddingVertical: 16,
  borderRadius: 12,
  alignItems: 'center',
};
const SNOOZE_DISABLED = { backgroundColor: '#3F3F52' };
const SNOOZE_TEXT = { fontSize: 16, fontWeight: '600', color: '#FFFFFF' };
const SNOOZE_TEXT_DISABLED = { color: '#D1D5DB' };
const SKIP_BUTTON = {
  marginTop: 12,
  paddingVertical: 12,
  minHeight: 48,
  justifyContent: 'center',
  alignItems: 'center',
  borderRadius: 12,
  backgroundColor: '#1A1A2E',
};
const SKIP_TEXT = {
  fontSize: 15,
  color: '#FFFFFF',
  textDecorationLine: 'underline',
};
const MISSED_BUTTON = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 48,
  backgroundColor: '#1A1A2E',
  paddingHorizontal: 16,
  paddingVertical: 8,
  borderRadius: 20,
  marginTop: 4,
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.4)',
};
const MISSED_TEXT = { color: '#FFFFFF', fontSize: 14, fontWeight: '700' };
const HIT_SLOP = { top: 12, bottom: 12, left: 24, right: 24 };

const medicine = {
  id: 'm1',
  name: 'Aspirin',
  dosage: '500mg',
  frequency: 1,
  isActive: true,
} as unknown as Medicine;

function renderButtons(overrides: Partial<React.ComponentProps<typeof AlarmActionButtons>> = {}) {
  const onTake = jest.fn();
  const onSnooze = jest.fn();
  const onSkip = jest.fn();
  const utils = render(
    <AlarmActionButtons
      canSnooze
      remainingSnoozes={3}
      snoozeDuration={5}
      language="tr"
      t={(k: string) => k}
      onTake={onTake}
      onSnooze={onSnooze}
      onSkip={onSkip}
      {...overrides}
    />
  );
  const touchables = utils.UNSAFE_root.findAllByType('TouchableOpacity' as never);
  const texts = utils.UNSAFE_root.findAllByType('Text' as never);
  return {
    ...utils,
    onTake,
    onSnooze,
    onSkip,
    take: touchables[0],
    snooze: touchables[1],
    skip: touchables[2],
    texts,
  };
}

function renderCard() {
  const onOpenMissedDoseGuide = jest.fn();
  const utils = render(
    <AlarmMedicineCard
      medicine={medicine}
      pulseAnim={{} as never}
      instructionDisplayText={null}
      t={(k: string) => k}
      onOpenMissedDoseGuide={onOpenMissedDoseGuide}
    />
  );
  const missed = utils.UNSAFE_root.findAllByType('TouchableOpacity' as never)[0];
  const textStyleOf = (label: string) => utils.getByText(label).props.style;
  return { ...utils, onOpenMissedDoseGuide, missed, textStyleOf };
}

const FALLBACK_BTN = { marginTop: 20, padding: 15, backgroundColor: '#4ECDC4', borderRadius: 10 };
// Yazı rengi zeminden hesaplanır: turkuaz (#4ECDC4) üstünde beyaz ~1,9:1 kalıyordu.
const FALLBACK_TEXT = { color: pickOnColor('#4ECDC4'), fontSize: 16, fontWeight: 'bold' };

function renderNotFound() {
  const onReturn = jest.fn();
  const utils = render(
    <AlarmMedicineNotFound language="tr" autoReturn={false} onReturn={onReturn} />
  );
  const btn = utils.UNSAFE_root.findAllByType('TouchableOpacity' as never)[0];
  return { ...utils, onReturn, btn, text: utils.getByText('Ana Ekrana Dön') };
}

describe('AlarmActionButtons - Kolay Mod KAPALI (karakterizasyon)', () => {
  beforeEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('Aldim dugmesi tek nesne ve bugunku literal', () => {
    const { take, getByText } = renderButtons();
    expect(take.props.style).toEqual(TAKE_BUTTON);
    expect(Array.isArray(take.props.style)).toBe(false);
    expect(getByText('alarm_take_now').props.style).toEqual(TAKE_TEXT);
  });

  it('Ertele dugmesi ve metni bugunku dizi bicimini korur', () => {
    const { snooze, getByText } = renderButtons();
    expect(snooze.props.style).toEqual([SNOOZE_BUTTON, false]);
    expect(getByText('5 dk ertele — 3 hak').props.style).toEqual([SNOOZE_TEXT, false]);
  });

  it('Atla dugmesi tek nesne, metni bugunku literal', () => {
    const { skip, getByText } = renderButtons();
    expect(skip.props.style).toEqual(SKIP_BUTTON);
    expect(Array.isArray(skip.props.style)).toBe(false);
    expect(getByText('İlacı Atla').props.style).toEqual(SKIP_TEXT);
  });

  it('erteleme hakki bitince devre disi stil ve durum korunur', () => {
    const { snooze, getByText } = renderButtons({ canSnooze: false, remainingSnoozes: 0 });
    expect(snooze.props.style).toEqual([SNOOZE_BUTTON, SNOOZE_DISABLED]);
    expect(snooze.props.disabled).toBe(true);
    expect(snooze.props.accessibilityState).toEqual({ disabled: true });
    expect(getByText('Erteleme hakkın bitti — "Aldım" ya da "İlacı Atla" seç').props.style).toEqual(
      [SNOOZE_TEXT, SNOOZE_TEXT_DISABLED]
    );
  });

  it('davranis prop lari ve basma olaylari', () => {
    const { take, snooze, skip, onTake, onSnooze, onSkip } = renderButtons();
    expect(take.props.accessibilityRole).toBe('button');
    expect(take.props.accessibilityLabel).toBe('alarm_take_now');
    expect(snooze.props.accessibilityRole).toBe('button');
    expect(snooze.props.accessibilityLabel).toBe('5 dk ertele — 3 hak');
    expect(skip.props.accessibilityLabel).toBe('İlacı Atla');
    expect(skip.props.hitSlop).toEqual(HIT_SLOP);
    fireEvent.press(take);
    fireEvent.press(snooze);
    fireEvent.press(skip);
    expect(onTake).toHaveBeenCalledTimes(1);
    expect(onSnooze).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledTimes(1);
  });
});

describe('AlarmMedicineCard - Kolay Mod KAPALI (karakterizasyon)', () => {
  beforeEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('Gec mi Kaldim dugmesi ve metni bugunku literal, minHeight 48 (MIN_TOUCH_TARGET)', () => {
    const { missed, textStyleOf, onOpenMissedDoseGuide } = renderCard();
    expect(missed.props.style).toEqual(MISSED_BUTTON);
    expect(Array.isArray(missed.props.style)).toBe(false);
    expect(flat(missed.props.style).minHeight).toBe(48);
    expect(textStyleOf('Geç mi Kaldım? Ne Yapmalıyım?')).toEqual(MISSED_TEXT);
    fireEvent.press(missed);
    expect(onOpenMissedDoseGuide).toHaveBeenCalledTimes(1);
  });

  it('ilac adi 36, doz 20 olarak kalir', () => {
    const { textStyleOf } = renderCard();
    expect(flat(textStyleOf('Aspirin')).fontSize).toBe(36);
    expect(flat(textStyleOf('500mg')).fontSize).toBe(20);
  });
});

describe('AlarmMedicineNotFound - Kolay Mod KAPALI (karakterizasyon)', () => {
  beforeEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('Ana Ekrana Don dugmesi ve metni bugunku literal', () => {
    const { btn, text, onReturn } = renderNotFound();
    expect(btn.props.style).toEqual(FALLBACK_BTN);
    expect(Array.isArray(btn.props.style)).toBe(false);
    expect(text.props.style).toEqual(FALLBACK_TEXT);
    expect(contrastRatio(FALLBACK_TEXT.color, '#4ECDC4') as number).toBeGreaterThanOrEqual(
      MIN_TEXT_CONTRAST
    );
    expect(btn.props.accessibilityRole).toBe('button');
    expect(btn.props.accessibilityLabel).toBe('Ana Ekrana Dön');
    fireEvent.press(btn);
    expect(onReturn).toHaveBeenCalledTimes(1);
  });
});

describe('Alarm ekrani - Kolay Mod ACIK', () => {
  beforeEach(() => mockUseSeniorMode.mockReturnValue(true));
  afterEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('Aldim, Ertele ve Atla dugmeleri en az SENIOR_TOUCH_TARGET yuksekliginde', () => {
    const { take, snooze, skip } = renderButtons();
    for (const btn of [take, snooze, skip]) {
      expect(flat(btn.props.style).minHeight).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    }
  });

  it('Ertele ve Atla metinleri buyur (19 / 18), Aldim metni 22 kalir', () => {
    const { getByText } = renderButtons();
    expect(flat(getByText('5 dk ertele — 3 hak').props.style).fontSize).toBe(19);
    expect(flat(getByText('İlacı Atla').props.style).fontSize).toBe(18);
    expect(flat(getByText('alarm_take_now').props.style).fontSize).toBe(22);
    for (const label of ['5 dk ertele — 3 hak', 'İlacı Atla', 'alarm_take_now']) {
      expect(flat(getByText(label).props.style).fontSize).toBeGreaterThanOrEqual(
        SENIOR_MIN_FONT_SIZE
      );
    }
  });

  it('Aldim dugmesinin mevcut stilleri korunur (yalniz minHeight eklenir)', () => {
    const { take } = renderButtons();
    expect(flat(take.props.style)).toEqual({ ...TAKE_BUTTON, minHeight: SENIOR_TOUCH_TARGET });
  });

  it('erteleme bitince devre disi arka plan ve renk korunur', () => {
    const { snooze, getByText } = renderButtons({ canSnooze: false, remainingSnoozes: 0 });
    expect(flat(snooze.props.style).backgroundColor).toBe('#3F3F52');
    expect(flat(snooze.props.style).minHeight).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    const text = flat(
      getByText('Erteleme hakkın bitti — "Aldım" ya da "İlacı Atla" seç').props.style
    );
    expect(text.color).toBe('#D1D5DB');
    expect(text.fontSize).toBe(19);
  });

  it('davranis prop lari ve basma olaylari kapali modla ayni', () => {
    const { take, snooze, skip, onTake, onSnooze, onSkip } = renderButtons();
    expect(take.props.accessibilityLabel).toBe('alarm_take_now');
    expect(snooze.props.accessibilityLabel).toBe('5 dk ertele — 3 hak');
    expect(skip.props.accessibilityLabel).toBe('İlacı Atla');
    expect(skip.props.hitSlop).toEqual(HIT_SLOP);
    fireEvent.press(take);
    fireEvent.press(snooze);
    fireEvent.press(skip);
    expect(onTake).toHaveBeenCalledTimes(1);
    expect(onSnooze).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('Gec mi Kaldim dugmesi Ingilizce arayuzde Ingilizce', () => {
    const { getByText, queryByText } = render(
      <AlarmMedicineCard
        medicine={medicine}
        pulseAnim={{} as never}
        instructionDisplayText={null}
        t={(k: string) => k}
        language="en"
        onOpenMissedDoseGuide={jest.fn()}
      />
    );
    expect(getByText('Running late? What should I do?')).toBeTruthy();
    expect(queryByText(/Geç mi/)).toBeNull();
  });

  it('Gec mi Kaldim dugmesi >=56 ve metni 17; ad 36 / doz 20 degismez', () => {
    const { missed, textStyleOf, onOpenMissedDoseGuide } = renderCard();
    expect(flat(missed.props.style).minHeight).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    expect(flat(missed.props.style).borderRadius).toBe(20);
    expect(flat(textStyleOf('Geç mi Kaldım? Ne Yapmalıyım?')).fontSize).toBe(17);
    expect(flat(textStyleOf('Aspirin')).fontSize).toBe(36);
    expect(flat(textStyleOf('500mg')).fontSize).toBe(20);
    fireEvent.press(missed);
    expect(onOpenMissedDoseGuide).toHaveBeenCalledTimes(1);
  });

  it('Ana Ekrana Don dugmesi >=56, metni 19; davranis ayni', () => {
    const { btn, text, onReturn } = renderNotFound();
    expect(flat(btn.props.style).minHeight).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    expect(flat(btn.props.style).backgroundColor).toBe('#4ECDC4');
    expect(flat(text.props.style).fontSize).toBe(19);
    expect(btn.props.accessibilityLabel).toBe('Ana Ekrana Dön');
    fireEvent.press(btn);
    expect(onReturn).toHaveBeenCalledTimes(1);
  });
});
