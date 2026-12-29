/**
 * Ölçüm penceresi: kullanıcının yazmadığı hiçbir sayı günlüğe (oradan ortalamalara ve
 * doktorun okuduğu PDF raporuna) geçmemeli.
 */
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import { RecordSymptomModal } from '../../../components/common/RecordSymptomModal';
import { lightColors } from '../../../contexts/ThemeContext';
import { useAppLockStore } from '../../../stores/appLockStore';
import { useSymptomStore } from '../../../stores/symptomStore';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
  // Gerçek Modal gibi: görünmezken içeriğini hiç çizmez.
  Modal: ({ visible, children }: { visible?: boolean; children?: React.ReactNode }) =>
    visible ? children : null,
  AccessibilityInfo: { announceForAccessibility: jest.fn() },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
  Platform: {
    OS: 'android',
    select: <T,>(o: { android?: T; default?: T }) => o.android ?? o.default,
  },
}));
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
// Yalnız önceki kayıtların silme onayı kullanır; o akış RecordSymptomModal.records testinde.
jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showConfirm: jest.fn() }),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// Dokunma bileşeni reanimated'a bağlı: testte düz host bileşeni.
jest.mock('../../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});

const SYSTOLIC = 'Büyük tansiyon (sistolik)';
const DIASTOLIC = 'Küçük tansiyon (diyastolik)';
const OPTIONAL_PULSE = 'Nabız (isteğe bağlı)';
const PULSE = 'Nabız (atım/dk)';
const GLUCOSE = 'Kan şekeri (mg/dL)';

const announce = AccessibilityInfo.announceForAccessibility as jest.Mock;
const logs = () => useSymptomStore.getState().logs;

function setup(language: 'tr' | 'en' = 'tr') {
  const onClose = jest.fn();
  const element = (visible: boolean) => (
    <RecordSymptomModal
      visible={visible}
      onClose={onClose}
      colors={lightColors}
      language={language}
    />
  );
  const screen = render(element(true));
  return {
    ...screen,
    onClose,
    setVisible: (visible: boolean) => screen.rerender(element(visible)),
    choose: (label: string) => fireEvent.press(screen.getByLabelText(label)),
    type: (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text),
    valueOf: (label: string) => screen.getByLabelText(label).props.value,
    save: () =>
      fireEvent.press(
        screen.getByLabelText(language === 'tr' ? 'Kaydet ve günlüğe ekle' : 'Save and log')
      ),
  };
}

beforeEach(() => {
  announce.mockClear();
  useSymptomStore.getState().clearAllLogs();
  useAppLockStore.setState({ isLocked: false, isCovering: false });
});

describe('RecordSymptomModal — boş açılış', () => {
  it('ölçüm alanları boş açılır', () => {
    const modal = setup();

    expect(modal.valueOf(SYSTOLIC)).toBe('');
    expect(modal.valueOf(DIASTOLIC)).toBe('');
    expect(modal.valueOf(OPTIONAL_PULSE)).toBe('');

    modal.choose('Şeker');
    expect(modal.valueOf(GLUCOSE)).toBe('');

    modal.choose('Nabız');
    expect(modal.valueOf(PULSE)).toBe('');
  });
});

describe('RecordSymptomModal — eksik ya da sayı olmayan değer', () => {
  it.each([
    ['Tansiyon', `Kaydedilmedi. Eksik: ${SYSTOLIC}, ${DIASTOLIC}.`],
    ['Şeker', `Kaydedilmedi. Eksik: ${GLUCOSE}.`],
    ['Nabız', `Kaydedilmedi. Eksik: ${PULSE}.`],
  ])('%s boşken kaydetmez, eksik alanı yazar ve ekran okuyucuya söyler', (type, message) => {
    const modal = setup();
    modal.choose(type);

    modal.save();

    expect(logs()).toEqual([]);
    expect(modal.onClose).not.toHaveBeenCalled();
    expect(modal.getByText(message)).toBeTruthy();
    expect(announce).toHaveBeenCalledWith(message);
  });

  it('İngilizcede de eksik alanı söyler', () => {
    const modal = setup('en');

    modal.save();

    const message = 'Not saved. Missing: Systolic pressure, Diastolic pressure.';
    expect(logs()).toEqual([]);
    expect(modal.getByText(message)).toBeTruthy();
    expect(announce).toHaveBeenCalledWith(message);
  });

  it('yalnız küçük tansiyon eksikse yalnız onu söyler', () => {
    const modal = setup();
    modal.type(SYSTOLIC, '134');

    modal.save();

    expect(logs()).toEqual([]);
    expect(modal.getByText(`Kaydedilmedi. Eksik: ${DIASTOLIC}.`)).toBeTruthy();
  });

  it.each(['abc', '12abc', '12/8', '-', '.'])('sayı olmayan "%s" kaydedilmez', text => {
    const modal = setup();
    modal.choose('Şeker');
    modal.type(GLUCOSE, text);

    modal.save();

    const message = `Kaydedilmedi. Sayı değil: ${GLUCOSE}.`;
    expect(logs()).toEqual([]);
    expect(modal.getByText(message)).toBeTruthy();
    expect(announce).toHaveBeenCalledWith(message);
  });

  it('isteğe bağlı nabız yazılmış ama sayı değilse sessizce atılmaz', () => {
    const modal = setup();
    modal.type(SYSTOLIC, '134');
    modal.type(DIASTOLIC, '86');
    modal.type(OPTIONAL_PULSE, '7x');

    modal.save();

    expect(logs()).toEqual([]);
    expect(modal.getByText(`Kaydedilmedi. Sayı değil: ${OPTIONAL_PULSE}.`)).toBeTruthy();
  });

  it('aynı eksikle yeniden kaydetmeye basınca uyarı yeniden okunur', () => {
    const modal = setup();

    modal.save();
    modal.save();

    expect(announce).toHaveBeenCalledTimes(2);
  });

  it('eksik tamamlanınca uyarı kalkar ve kayıt yapılır', () => {
    const modal = setup();
    modal.choose('Şeker');
    modal.save();

    modal.type(GLUCOSE, '104');
    expect(modal.queryByText(/Kaydedilmedi/)).toBeNull();

    modal.save();
    expect(logs()).toHaveLength(1);
  });

  it('başka türe geçince önceki türün uyarısı kalmaz', () => {
    const modal = setup();
    modal.save();

    modal.choose('Şeker');

    expect(modal.queryByText(/Kaydedilmedi/)).toBeNull();
  });
});

describe('RecordSymptomModal — geçerli kayıt', () => {
  it('tansiyonu ve nabzı yazıldığı gibi kaydedip kapanır', () => {
    const modal = setup();
    modal.type(SYSTOLIC, '134');
    modal.type(DIASTOLIC, '86');
    modal.type(OPTIONAL_PULSE, '91');

    modal.save();

    expect(logs()).toHaveLength(1);
    expect(logs()[0]).toMatchObject({
      type: 'blood_pressure',
      systolic: 134,
      diastolic: 86,
      pulse: 91,
    });
    expect(modal.onClose).toHaveBeenCalledTimes(1);
    expect(announce).not.toHaveBeenCalled();
  });

  it('nabız yazılmadan tansiyon kaydedilir, nabız uydurulmaz', () => {
    const modal = setup();
    modal.type(SYSTOLIC, '134');
    modal.type(DIASTOLIC, '86');

    modal.save();

    expect(logs()).toHaveLength(1);
    expect(logs()[0].pulse).toBeUndefined();
  });

  it.each([
    ['104', 104],
    [' 104 ', 104],
    ['98,5', 98.5],
    ['98.5', 98.5],
  ])('şeker "%s" yuvarlanmadan kaydedilir', (text, expected) => {
    const modal = setup();
    modal.choose('Şeker');
    modal.type(GLUCOSE, text);

    modal.save();

    expect(logs()).toHaveLength(1);
    expect(logs()[0]).toMatchObject({ type: 'blood_sugar', glucose: expected });
  });

  it('nabız türünde yazılan nabız kaydedilir', () => {
    const modal = setup();
    modal.choose('Nabız');
    modal.type(PULSE, '64');

    modal.save();

    expect(logs()).toHaveLength(1);
    expect(logs()[0]).toMatchObject({ type: 'heart_rate', pulse: 64 });
  });

  it('belirtide sayı istenmez; başka türde yazılan sayı da kayda karışmaz', () => {
    const modal = setup();
    modal.type(SYSTOLIC, '134');
    modal.choose('Baş dönmesi');
    modal.choose('Orta');

    modal.save();

    expect(logs()).toHaveLength(1);
    const [log] = logs();
    expect(log).toMatchObject({ type: 'dizziness', severity: 'moderate' });
    expect([log.systolic, log.diastolic, log.pulse, log.glucose]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe('RecordSymptomModal — belirti şiddeti', () => {
  const selected = (modal: ReturnType<typeof setup>) =>
    ['Hafif', 'Orta', 'Şiddetli'].filter(
      label => modal.getByLabelText(label).props.accessibilityState.checked
    );

  it('seçili gelmez; seçilmeden kaydedilmez, ekranda yazar ve ekran okuyucuya söylenir', () => {
    const modal = setup();
    modal.choose('Baş dönmesi');
    expect(selected(modal)).toEqual([]);

    modal.save();

    const message = 'Kaydedilmedi. Eksik: Şiddet.';
    expect(logs()).toEqual([]);
    expect(modal.onClose).not.toHaveBeenCalled();
    expect(modal.getByText(message)).toBeTruthy();
    expect(announce).toHaveBeenCalledWith(message);
  });

  it('İngilizcede de eksik şiddeti söyler', () => {
    const modal = setup('en');
    modal.choose('Dizziness');

    modal.save();

    expect(logs()).toEqual([]);
    expect(modal.getByText('Not saved. Missing: Severity.')).toBeTruthy();
  });

  it('seçilince uyarı kalkar ve seçilen şiddet kaydedilir', () => {
    const modal = setup();
    modal.choose('Baş dönmesi');
    modal.save();

    modal.choose('Hafif');
    expect(modal.queryByText(/Kaydedilmedi/)).toBeNull();

    modal.save();
    expect(logs()).toHaveLength(1);
    expect(logs()[0]).toMatchObject({ type: 'dizziness', severity: 'mild' });
  });

  it('bir belirti için seçilen şiddet başka belirtiye geçmez', () => {
    const modal = setup();
    modal.choose('Baş dönmesi');
    modal.choose('Şiddetli');

    modal.choose('Bulantı');

    expect(selected(modal)).toEqual([]);
  });

  it('ölçüm kaydında şiddet istenmez', () => {
    const modal = setup();
    modal.choose('Nabız');
    modal.type(PULSE, '64');

    modal.save();

    expect(logs()).toHaveLength(1);
    expect(logs()[0].severity).toBeUndefined();
  });
});

describe('RecordSymptomModal — yeniden açılış', () => {
  it('kaydedilmeden kapatılan pencere boş açılır', () => {
    const modal = setup();
    modal.type(SYSTOLIC, '134');
    modal.type(DIASTOLIC, '86');
    modal.type(OPTIONAL_PULSE, '91');

    modal.setVisible(false);
    modal.setVisible(true);

    expect(modal.valueOf(SYSTOLIC)).toBe('');
    expect(modal.valueOf(DIASTOLIC)).toBe('');
    expect(modal.valueOf(OPTIONAL_PULSE)).toBe('');
  });

  it('kaydettikten sonra yeniden açılınca önceki sayı kalmaz ve ikinci kez kaydedilmez', () => {
    const modal = setup();
    modal.choose('Şeker');
    modal.type(GLUCOSE, '104');
    modal.save();

    modal.setVisible(false);
    modal.setVisible(true);
    modal.choose('Şeker');
    expect(modal.valueOf(GLUCOSE)).toBe('');

    modal.save();
    expect(logs()).toHaveLength(1);
  });

  it('uygulama kilidi pencereyi geçici olarak gizlerse yazılan sayı kaybolmaz', () => {
    const modal = setup();
    modal.type(SYSTOLIC, '134');

    act(() => useAppLockStore.setState({ isLocked: true }));
    expect(modal.queryByLabelText(SYSTOLIC)).toBeNull();
    act(() => useAppLockStore.setState({ isLocked: false }));

    expect(modal.valueOf(SYSTOLIC)).toBe('134');
  });
});
