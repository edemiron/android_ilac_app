/**
 * Tıbbi Kimlik düzenlenirken uygulama kilitlenirse yarım kalan bilgi kaybolmamalı.
 *
 * Kilitlenen pencerenin içi kaldırılır. Tarih penceresi Tıbbi Kimlik penceresinin İÇİNDE
 * çizildiği için seçilmekte olan tarih kilit açılınca eskisine dönüyordu.
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));
jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  // Android'deki gibi: görünmeyen pencerenin içi hiç kurulmaz.
  Modal: ({ visible = true, children }: { visible?: boolean; children?: unknown }) =>
    visible ? children : null,
  TextInput: 'TextInput',
  Switch: 'Switch',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: { create: (s: any) => s, hairlineWidth: 1, flatten: (s: any) => s },
  Linking: { openURL: jest.fn() },
  Platform: { OS: 'android', select: (obj: any) => obj.android ?? obj.default },
}));
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});
jest.mock('../../services/widgetService', () => ({
  updateWidgetData: jest.fn(),
  updateWidgetAdherence: jest.fn(),
}));
// Tarih penceresi gerçek; yalnız çark yerine tek dokunuşla tarih veren bir düğme var.
jest.mock('../../components/common/wheel', () =>
  jest.requireActual('../../components/common/wheel/WheelDatePickerModal')
);
jest.mock('../../components/common/wheel/WheelDatePicker', () => ({
  WheelDatePicker: ({ onChange }: { onChange: (iso: string) => void }) => {
    const ReactLocal = require('react');
    return ReactLocal.createElement(
      'Text',
      { onPress: () => onChange('1950-05-05') },
      'çarkı 05.05.1950 yap'
    );
  },
}));
jest.mock('../../components/common/wheel/constants', () => ({ WHEEL_CONTAINER_HEIGHT: 200 }));

import { MedicalIdModal } from '../../components/medicalId/MedicalIdModal';
import { lightColors } from '../../contexts/ThemeContext';
import { clearAppLockState, setAppLockState } from '../../stores/appLockStore';
import { useMedicalIdStore } from '../../stores/medicalIdStore';

const isNameShown = () => screen.queryByDisplayValue('Ayşe Kaya') !== null;

afterEach(() => act(() => clearAppLockState()));

it('kilit açılınca yazılan ad ve seçilmekte olan tarih yerinde durur', () => {
  useMedicalIdStore.getState().updateMedicalId({ fullName: 'Ayşe', birthDate: '1960-01-01' });
  render(
    <MedicalIdModal visible onClose={jest.fn()} colors={lightColors} isDark={false} language="tr" />
  );
  fireEvent.press(screen.getByText('Kimlik bilgilerini düzenle'));
  fireEvent.changeText(screen.getByDisplayValue('Ayşe'), 'Ayşe Kaya');
  fireEvent.press(screen.getByLabelText('Doğum tarihi seçiciyi aç'));
  fireEvent.press(screen.getByText('çarkı 05.05.1950 yap'));

  act(() => setAppLockState({ isLocked: true, isCovering: true }));
  expect(isNameShown()).toBe(false);
  expect(screen.queryAllByText('Tamam')).toHaveLength(0);

  act(() => clearAppLockState());
  expect(isNameShown()).toBe(true);
  fireEvent.press(screen.getByText('Tamam'));
  fireEvent.press(screen.getByText('Kaydet'));

  expect(useMedicalIdStore.getState().data).toMatchObject({
    fullName: 'Ayşe Kaya',
    birthDate: '1950-05-05',
  });
});
