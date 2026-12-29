/**
 * Önceki kayıtlar: kullanıcı yanlış ya da uydurma bir ölçümü görüp silebilmeli; silinen kayıt
 * geri gelmediği için onaysız silinmemeli.
 *
 * Pencereler, uyarı sağlayıcısı ve günlük gerçek; React Native bileşenleri taklit.
 */
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import { RecordSymptomModal } from '../../../components/common/RecordSymptomModal';
import { AlertProvider } from '../../../contexts/AlertContext';
import { lightColors } from '../../../contexts/ThemeContext';
import { useSymptomStore, type SymptomLog } from '../../../stores/symptomStore';

jest.mock('react-native', () => {
  const ReactLocal = require('react');
  return {
    __esModule: true,
    View: 'View',
    Text: 'Text',
    TextInput: 'TextInput',
    TouchableOpacity: 'TouchableOpacity',
    Pressable: 'Pressable',
    ScrollView: 'ScrollView',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    ActivityIndicator: 'ActivityIndicator',
    FlatList: ({
      data,
      renderItem,
      keyExtractor,
      ListEmptyComponent,
    }: {
      data: SymptomLog[];
      renderItem: (info: { item: SymptomLog }) => React.ReactNode;
      keyExtractor: (item: SymptomLog) => string;
      ListEmptyComponent: React.ReactNode;
    }) =>
      data.length === 0
        ? ListEmptyComponent
        : data.map(item =>
            ReactLocal.createElement(
              ReactLocal.Fragment,
              { key: keyExtractor(item) },
              renderItem({ item })
            )
          ),
    // Gerçek Modal gibi: görünmezken içeriğini hiç çizmez.
    Modal: ({ visible, children }: { visible?: boolean; children?: React.ReactNode }) =>
      visible ? children : null,
    AccessibilityInfo: { announceForAccessibility: jest.fn() },
    StyleSheet: {
      create: <T,>(s: T): T => s,
      flatten: <T,>(s: T): T => s,
      hairlineWidth: 1,
      absoluteFillObject: {},
    },
    Platform: {
      OS: 'android',
      select: <T,>(o: { android?: T; default?: T }) => o.android ?? o.default,
    },
  };
});
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  const theme = { colors: actual.lightColors, isDark: false };
  return { ...actual, useTheme: () => theme, useThemeSafe: () => theme };
});
jest.mock('../../../contexts/LanguageContext', () => {
  const language = { language: 'tr', t: (key: string) => key };
  return { useLanguage: () => language, useLanguageSafe: () => language };
});
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../components/common/MotiPressable', () => ({ MotiPressable: 'MotiPressable' }));

const announce = AccessibilityInfo.announceForAccessibility as jest.Mock;
const logs = () => useSymptomStore.getState().logs;

const INVENTED: SymptomLog = {
  id: 'uydurma',
  type: 'blood_pressure',
  timestamp: new Date(2026, 11, 28, 9, 5).toISOString(),
  systolic: 120,
  diastolic: 80,
  pulse: 72,
};
const MEASURED: SymptomLog = {
  id: 'olculen',
  type: 'blood_sugar',
  timestamp: new Date(2026, 11, 29, 22, 33).toISOString(),
  glucose: 98.5,
  medicineName: 'Metformin',
  notes: 'Açken ölçtüm',
};
const DIZZY: SymptomLog = {
  id: 'belirti',
  type: 'dizziness',
  timestamp: new Date(2026, 11, 27, 14, 0).toISOString(),
  severity: 'moderate',
};

const DELETE_INVENTED = 'Sil: Tansiyon, 120/80 mmHg, nabız 72, 28 Aralık 2026 09:05';

function setup(records: SymptomLog[], language: 'tr' | 'en' = 'tr') {
  useSymptomStore.setState({ logs: records });
  return render(
    <AlertProvider>
      <RecordSymptomModal visible onClose={jest.fn()} colors={lightColors} language={language} />
    </AlertProvider>
  );
}

beforeEach(() => announce.mockClear());

describe('Önceki kayıtlar', () => {
  it('kayıt yokken düğme çıkmaz', () => {
    const screen = setup([]);

    expect(screen.queryByText(/Önceki kayıtlar/)).toBeNull();
  });

  it('kayıtları türü, değeri, tarihi, ilacı ve notuyla listeler', () => {
    const screen = setup([MEASURED, INVENTED, DIZZY]);

    fireEvent.press(screen.getByLabelText('Önceki kayıtlar (3)'));

    expect(screen.getByText('98,5 mg/dL')).toBeTruthy();
    expect(screen.getByText('29 Aralık 2026 22:33')).toBeTruthy();
    expect(screen.getByText('Metformin')).toBeTruthy();
    expect(screen.getByText('Açken ölçtüm')).toBeTruthy();
    expect(screen.getByText('120/80 mmHg, nabız 72')).toBeTruthy();
    expect(screen.getByText('Baş dönmesi')).toBeTruthy();
    expect(screen.getByText('Orta')).toBeTruthy();
  });

  it('silme önce hangi kaydın silineceğini sorar; vazgeçince kayıt kalır', () => {
    const screen = setup([MEASURED, INVENTED]);
    fireEvent.press(screen.getByLabelText('Önceki kayıtlar (2)'));

    fireEvent.press(screen.getByLabelText(DELETE_INVENTED));

    expect(screen.getByText('Kayıt silinsin mi?')).toBeTruthy();
    expect(
      screen.getByText(/Tansiyon, 120\/80 mmHg, nabız 72, 28 Aralık 2026 09:05[^]*Geri alınamaz/)
    ).toBeTruthy();
    expect(logs()).toHaveLength(2);

    fireEvent.press(screen.getByText('Vazgeç'));

    expect(screen.queryByText('Kayıt silinsin mi?')).toBeNull();
    expect(logs()).toEqual([MEASURED, INVENTED]);
    expect(announce).not.toHaveBeenCalled();
  });

  it('onaylanınca yalnız o kayıt silinir ve ekran okuyucuya söylenir', () => {
    const screen = setup([MEASURED, INVENTED, DIZZY]);
    fireEvent.press(screen.getByLabelText('Önceki kayıtlar (3)'));

    fireEvent.press(screen.getByLabelText(DELETE_INVENTED));
    fireEvent.press(screen.getByText('Sil'));

    expect(logs()).toEqual([MEASURED, DIZZY]);
    expect(screen.queryByLabelText(DELETE_INVENTED)).toBeNull();
    expect(screen.queryByText('Kayıt silinsin mi?')).toBeNull();
    expect(announce).toHaveBeenCalledWith('Kayıt silindi.');
  });

  it('son kayıt silinince liste boş olduğunu söyler', () => {
    const screen = setup([INVENTED]);
    fireEvent.press(screen.getByLabelText('Önceki kayıtlar (1)'));

    fireEvent.press(screen.getByLabelText(DELETE_INVENTED));
    fireEvent.press(screen.getByText('Sil'));

    expect(logs()).toEqual([]);
    expect(screen.getByText('Kayıt kalmadı.')).toBeTruthy();
  });

  it('listeden dönünce yarım kalan ölçüm yerinde durur', () => {
    const screen = setup([INVENTED]);
    fireEvent.changeText(screen.getByLabelText('Büyük tansiyon (sistolik)'), '134');
    fireEvent.press(screen.getByLabelText('Önceki kayıtlar (1)'));
    expect(screen.queryByLabelText('Büyük tansiyon (sistolik)')).toBeNull();

    fireEvent.press(screen.getAllByLabelText('Listeyi kapat')[0]);

    expect(screen.getByLabelText('Büyük tansiyon (sistolik)').props.value).toBe('134');
  });

  it('İngilizcede de listeler ve siler', () => {
    const screen = setup([INVENTED], 'en');
    fireEvent.press(screen.getByLabelText('Previous records (1)'));

    fireEvent.press(
      screen.getByLabelText('Delete: Blood pressure, 120/80 mmHg, pulse 72, 28 December 2026 09:05')
    );
    expect(screen.getByText('Delete this record?')).toBeTruthy();
    fireEvent.press(screen.getByText('Delete'));

    expect(logs()).toEqual([]);
    expect(screen.getByText('No records left.')).toBeTruthy();
    expect(announce).toHaveBeenCalledWith('Record deleted.');
  });
});
