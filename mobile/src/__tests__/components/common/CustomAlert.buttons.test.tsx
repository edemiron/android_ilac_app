/**
 * Uygulama uyarısının düğme kuralları: yerel `Alert.alert` kutularının yerini aldığı için onun gibi
 * davranır. Düğme önce kutuyu kapatır, sonra işini yapar; `cancelable: false` kutuyu geri tuşu kapatmaz.
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  Modal: 'Modal',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => (key === 'ok' ? 'Tamam' : key) }),
}));
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));

import { AlertProvider, useAlert } from '../../../contexts/AlertContext';

type AlertOptions = Parameters<ReturnType<typeof useAlert>['showAlert']>[0];

let showAlert: (options: AlertOptions) => void;
function Opener({ options }: { options: AlertOptions }) {
  const alert = useAlert();
  showAlert = alert.showAlert;
  return <Text onPress={() => alert.showAlert(options)}>aç</Text>;
}

function open(options: AlertOptions) {
  render(
    <AlertProvider>
      <Opener options={options} />
    </AlertProvider>
  );
  fireEvent.press(screen.getByText('aç'));
}

const alertWindow = () => screen.UNSAFE_getByType('Modal' as any);
const isOpen = () => alertWindow().props.visible;
const pressBack = () => fireEvent(alertWindow(), 'requestClose');

describe('uygulama uyarısının düğmeleri', () => {
  it('işi olan "Vazgeç" düğmesi de kutuyu kapatır', () => {
    const onCancel = jest.fn();
    open({
      title: 'Kaydedilsin mi?',
      buttons: [{ text: 'Vazgeç', style: 'cancel', onPress: onCancel }],
    });

    fireEvent.press(screen.getByText('Vazgeç'));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(false);
  });

  it('düğmenin açtığı yeni uyarı ekranda kalır', () => {
    open({
      title: 'Kaydedilsin mi?',
      buttons: [{ text: 'Kaydet', onPress: () => showAlert({ title: 'Kaydedildi' }) }],
    });

    fireEvent.press(screen.getByText('Kaydet'));

    expect(screen.getByText('Kaydedildi')).toBeTruthy();
    expect(isOpen()).toBe(true);
  });

  it('geri tuşu kutuyu kapatır', () => {
    open({ title: 'Bilgi' });
    pressBack();
    expect(isOpen()).toBe(false);
  });

  it('`cancelable: false` kutu geri tuşuyla kapanmaz, düğmesiyle kapanır', () => {
    open({ title: 'Kaydedildi', cancelable: false });

    pressBack();
    expect(isOpen()).toBe(true);

    fireEvent.press(screen.getByText('Tamam'));
    expect(isOpen()).toBe(false);
  });
});
