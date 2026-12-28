/**
 * Güvenlik ekranı, kilit kapısının okuduğu kaydı gösterir.
 *
 * Kilitlenen hata: ekran store'daki `settings.securityEnabled`i, kapı ise `@security_settings`
 * kaydını okuyordu. Store buluttan ve yedekten değiştiği için ekran "Uygulama kilidi açık" derken
 * uygulama PIN sormayabiliyordu (ya da tersi). Burada store bilerek kaydın TERSİNİ söyler;
 * `utils/security` ile AsyncStorage/SecureStore akışı gerçektir.
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

let mockStoreSettings: Record<string, unknown> = {};
const mockShowAlert = jest.fn();

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  Image: 'Image',
  Switch: 'Switch',
  TouchableOpacity: 'TouchableOpacity',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
  Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
  Vibration: { vibrate: jest.fn() },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: () => ({ settings: mockStoreSettings, updateSettings: jest.fn() }),
}));

jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: new Proxy({}, { get: () => '#000000' }), isDark: false }),
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => key }),
}));

jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ canGoBack: () => false, navigate: jest.fn(), goBack: jest.fn() }),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import SecurityScreen from '../../screens/SecurityScreen';
import {
  isPinSet,
  resolveEffectiveSecuritySettings,
  savePin,
  saveSecuritySettings,
  type SecuritySettings,
} from '../../utils/security';

const PIN = '8294';
const LOCK_ON: SecuritySettings = {
  securityEnabled: true,
  securityType: 'pin',
  biometricsEnabled: false,
  lockTimeout: 5,
};
const LOCK_OFF: SecuritySettings = { ...LOCK_ON, securityEnabled: false };

/** Kapının okuduğu ham kayıt. */
const storedRecord = async (): Promise<SecuritySettings> =>
  JSON.parse((await AsyncStorage.getItem('@security_settings')) ?? 'null');

const storeSays = (settings: Partial<SecuritySettings>) => {
  mockStoreSettings = { ...LOCK_OFF, securityType: 'none', lockTimeout: 0, ...settings };
};

const openScreen = async () => {
  render(<SecurityScreen />);
  await screen.findByText('Koruma durumu');
};

const press = async (element: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    fireEvent.press(element);
  });
};

const lockSwitch = () => screen.getByLabelText('Uygulama kilidi');
const biometricSwitch = () => screen.getByLabelText(/^Biyometrik giriş/);

/** `useSecurityGate` ile aynı karar: uygulama açılırken kilit istenecek mi? */
const gateLocks = async () => {
  const settings = await resolveEffectiveSecuritySettings();
  return Boolean(settings?.securityEnabled && settings.securityType !== 'none');
};

const expectScreenMatchesGate = async (locked: boolean) => {
  expect(await gateLocks()).toBe(locked);
  expect(screen.queryByText('Uygulama kilidi açık') !== null).toBe(locked);
  expect(screen.queryByText('Uygulama kilidi kapalı') !== null).toBe(!locked);
  expect(lockSwitch().props.accessibilityState).toMatchObject({ checked: locked });
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  storeSays({});
});

describe('ekrandaki durum kapının kaydından gelir', () => {
  it('store "açık" derken kayıt kapalıysa ekran kapalı gösterir', async () => {
    await savePin(PIN);
    await saveSecuritySettings(LOCK_OFF);
    storeSays(LOCK_ON);

    await openScreen();

    await expectScreenMatchesGate(false);
    expect(screen.getByLabelText(/Aktif kilit modu.*Kapalı/)).toBeTruthy();
  });

  it('store "kapalı" derken kayıt açıksa ekran açık gösterir', async () => {
    await savePin(PIN);
    await saveSecuritySettings(LOCK_ON);

    await openScreen();

    await expectScreenMatchesGate(true);
    expect(screen.getByLabelText(/Aktif kilit modu.*PIN/)).toBeTruthy();
  });

  it('ikinci cihaz: PIN ve kayıt yokken buluttan gelen "açık" gösterilmez', async () => {
    storeSays({ securityEnabled: true });

    await openScreen();

    await expectScreenMatchesGate(false);
  });

  it('eski sürümden kalan kayıtsız PIN: kapı kilitlediği için ekran açık gösterir', async () => {
    await savePin(PIN);

    await openScreen();

    await expectScreenMatchesGate(true);
  });
});

describe('ekrandaki işlemler kaydı bozmaz', () => {
  it('kilit süresini değiştirmek açık kilidi kapatmaz', async () => {
    await savePin(PIN);
    await saveSecuritySettings(LOCK_ON);
    await openScreen();

    await press(screen.getByLabelText('15 dakika'));

    expect(await storedRecord()).toEqual({ ...LOCK_ON, lockTimeout: 15 });
    await expectScreenMatchesGate(true);
  });

  it('kilit kapatılıp açıldığında kayıt ve ekran birlikte değişir', async () => {
    await savePin(PIN);
    await saveSecuritySettings(LOCK_ON);
    await openScreen();

    await press(lockSwitch());
    await expectScreenMatchesGate(false);

    await press(lockSwitch());
    await expectScreenMatchesGate(true);
    expect(await storedRecord()).toEqual(LOCK_ON);
  });

  it('PIN varken yöntemi "none" kalmış kayıt açılınca kapı gerçekten kilitler', async () => {
    await savePin(PIN);
    await saveSecuritySettings({ ...LOCK_OFF, securityType: 'none' });
    await openScreen();

    await press(lockSwitch());

    await expectScreenMatchesGate(true);
  });

  it('PIN yok, biyometrik açılmamış: kilit açılmaz, kullanıcı uyarılır', async () => {
    await openScreen();

    await press(lockSwitch());

    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Güvenlik Yöntemi Gerekli' })
    );
    await expectScreenMatchesGate(false);
  });

  it('tek yöntem biyometrikken biyometrik kapatılırsa ekran da kapalı gösterir', async () => {
    await saveSecuritySettings({
      ...LOCK_ON,
      securityType: 'biometric',
      biometricsEnabled: true,
    });
    await openScreen();
    await expectScreenMatchesGate(true);

    await press(biometricSwitch());

    await expectScreenMatchesGate(false);
  });

  it('PIN varken biyometrik açılınca kilit açık kalır ve iki yöntem de yazılır', async () => {
    await savePin(PIN);
    await saveSecuritySettings(LOCK_ON);
    await openScreen();

    await press(biometricSwitch());

    expect(LocalAuthentication.authenticateAsync).toHaveBeenCalled();
    expect(await storedRecord()).toEqual({
      ...LOCK_ON,
      securityType: 'both',
      biometricsEnabled: true,
    });
    await expectScreenMatchesGate(true);
  });

  it('PIN silinince kilit hem kayıtta hem ekranda kapanır', async () => {
    await savePin(PIN);
    await saveSecuritySettings(LOCK_ON);
    await openScreen();

    await press(screen.getByLabelText(/PIN.*değiştir/i));
    await press(screen.getByText('PIN korumasını kaldır'));
    const { buttons } = mockShowAlert.mock.calls[0][0];
    await act(async () => {
      await buttons[1].onPress();
    });

    expect(await isPinSet()).toBe(false);
    expect((await storedRecord()).securityEnabled).toBe(false);
    expect(await gateLocks()).toBe(false);
  });

  it('kayıt yazılamazsa ekran eski (gerçek) durumu göstermeye devam eder', async () => {
    await savePin(PIN);
    await saveSecuritySettings(LOCK_OFF);
    await openScreen();
    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('disk dolu'));

    await press(lockSwitch());

    await expectScreenMatchesGate(false);
    expect(mockShowAlert).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' }));
  });
});
