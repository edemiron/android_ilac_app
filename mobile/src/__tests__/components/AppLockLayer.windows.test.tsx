/**
 * Uygulama kilidi ve açık pencereler (React Native `Modal`).
 *
 * Android'de her `Modal` kendi penceresinde açılır; kilit katmanı ana pencerede kaldığı için
 * kilitlenince açık rıza penceresi, bakıcı uyarısı ve seçim pencereleri PIN ekranının üstünde
 * duruyor ve PIN girmeden kullanılabiliyordu.
 *
 * Gezinme, kapı, kilit katmanı, uyarılar ve pencereler gerçek; React Native bileşenleri, güvenlik
 * deposu ve rızanın kaydı taklit.
 */
import React, { useState } from 'react';

const mockAppStateListeners: Array<(state: string) => void> = [];
const mockBackListeners: Array<() => boolean> = [];
const mockExitApp = jest.fn();
jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  Pressable: 'Pressable',
  TouchableOpacity: 'TouchableOpacity',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
  // Android'deki gibi: görünmeyen pencerenin içi hiç kurulmaz.
  Modal: ({ visible = true, children }: { visible?: boolean; children?: unknown }) =>
    visible ? children : null,
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: (style: unknown) => Object.assign({}, ...[style].flat(3).filter(Boolean)),
    absoluteFillObject: {},
    hairlineWidth: 1,
  },
  Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
  I18nManager: { getConstants: () => ({ isRTL: false }) },
  BackHandler: {
    exitApp: () => mockExitApp(),
    addEventListener: (_event: string, listener: () => boolean) => {
      mockBackListeners.push(listener);
      return { remove: () => mockBackListeners.splice(mockBackListeners.indexOf(listener), 1) };
    },
  },
  Linking: {
    getInitialURL: () => Promise.resolve(null),
    addEventListener: () => ({ remove: () => undefined }),
  },
  Animated: {},
  useWindowDimensions: () => ({ width: 360, height: 800, fontScale: 1, scale: 2 }),
  AppState: {
    addEventListener: (_event: string, listener: (state: string) => void) => {
      mockAppStateListeners.push(listener);
      return {
        remove: () => {
          const index = mockAppStateListeners.indexOf(listener);
          if (index >= 0) mockAppStateListeners.splice(index, 1);
        },
      };
    },
  },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => (key === 'ok' ? 'Tamam' : key) }),
}));
jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));
jest.mock('../../utils/security', () => ({
  resolveEffectiveSecuritySettings: jest.fn(),
  authenticateWithBiometrics: jest.fn(),
  cancelBiometricPrompt: jest.fn(),
  isPinSet: jest.fn().mockResolvedValue(true),
  verifyPin: jest.fn(),
  updateLastActiveTime: jest.fn().mockResolvedValue(undefined),
  getLastActiveTime: jest.fn().mockResolvedValue(null),
  shouldLockApp: jest.fn().mockResolvedValue(true),
}));
jest.mock('../../utils/notifications/nativeAlarm', () => ({ isDeviceLocked: jest.fn() }));
jest.mock('../../services/consentActions', () => ({ decideConsent: jest.fn() }));

import {
  BaseNavigationContainer,
  createNavigationContainerRef,
  createNavigatorFactory,
  StackRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import { act, configure, fireEvent, render, screen } from '@testing-library/react-native';
import { Text, TextInput } from 'react-native';

import { AppLockLayer, AppLockScreen } from '../../components/AppLockLayer';
import { ModalSheet } from '../../components/common/ModalSheet';
import { SkipReasonModal } from '../../components/common/SkipReasonModal';
import { ConsentPromptHost } from '../../components/privacy/ConsentPromptHost';
import { AlertProvider, useAlert } from '../../contexts/AlertContext';
import { AUTO_LOCK_MIN_BACKGROUND_MS, useSecurityGate } from '../../hooks/useSecurityGate';
import { decideConsent } from '../../services/consentActions';
import { useConsentPromptStore } from '../../services/consentPrompt';
import { useConsentStore } from '../../stores/consentStore';
import * as security from '../../utils/security';

// "Ekranda var mı?" sorusunu soruyoruz; pencereler ekran okuyucu işaretinden etkilenmez.
configure({ defaultIncludeHiddenElements: true });

const mockedSecurity = security as jest.Mocked<typeof security>;
const mockDecideConsent = decideConsent as jest.Mock;

// --- App.tsx'teki yerleşim: uyarılar ve rıza penceresi kök Stack'in dışında ----
function TestStackNavigator(props: any) {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(StackRouter, props);
  return (
    <NavigationContent>
      {state.routes.map(route => (
        <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
      ))}
    </NavigationContent>
  );
}
const Stack = (createNavigatorFactory(TestStackNavigator) as any)();
const navigation = createNavigationContainerRef<any>();

const deleteMedicine = jest.fn();
/** İçinde form taşıyan bir pencere ve genel onay uyarısı açabilen ekran. */
function MainScreen() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [note, setNote] = useState('');
  const { showConfirm } = useAlert();
  return (
    <>
      <Text onPress={() => setIsFormOpen(true)}>Form aç</Text>
      <Text onPress={() => showConfirm('İlaç silinsin mi?', 'Geri alınamaz.', deleteMedicine)}>
        Sil
      </Text>
      <ModalSheet visible={isFormOpen} title="Not ekle" onClose={() => setIsFormOpen(false)}>
        <TextInput testID="not" value={note} onChangeText={setNote} />
      </ModalSheet>
    </>
  );
}

const skipDose = jest.fn();
function AlarmScreen() {
  const [isSkipOpen, setIsSkipOpen] = useState(false);
  return (
    <>
      <Text>ekran:Alarm</Text>
      <Text onPress={() => setIsSkipOpen(true)}>Atla</Text>
      <SkipReasonModal
        visible={isSkipOpen}
        medicineName="Deneme"
        onCancel={() => setIsSkipOpen(false)}
        onConfirm={skipDose}
      />
    </>
  );
}

let showCaregiverAlert: (visible: boolean) => void = () => undefined;
function LockedApp({ route }: { route: string }) {
  const [canAsk, setCanAsk] = useState(false);
  const [isCaregiverAlertOpen, setIsCaregiverAlertOpen] = useState(false);
  showCaregiverAlert = setIsCaregiverAlertOpen;
  const gate = useSecurityGate({ canAsk });
  return (
    <BaseNavigationContainer
      ref={navigation}
      initialState={{ index: 0, routes: [{ name: route }] }}
    >
      <Stack.Navigator
        layout={({ state, children }: any) => (
          <AppLockLayer
            gate={gate}
            activeRouteName={state.routes[state.index]?.name}
            onCanAskChange={setCanAsk}
          >
            {children}
          </AppLockLayer>
        )}
        screenLayout={({ route: current, children }: any) => (
          <AppLockScreen gate={gate} routeName={current.name}>
            {children}
          </AppLockScreen>
        )}
      >
        <Stack.Screen name="Main" component={MainScreen} />
        <Stack.Screen name="Alarm" component={AlarmScreen} />
      </Stack.Navigator>
      <ModalSheet
        visible={isCaregiverAlertOpen}
        title="Hastanız dozu kaçırdı"
        onClose={jest.fn()}
      />
    </BaseNavigationContainer>
  );
}

const flush = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 10));
  });
const press = async (text: string) => {
  await act(async () => {
    fireEvent.press(screen.getByText(text));
  });
};
const submitPin = async (result: { success: boolean; error?: string }) => {
  mockedSecurity.verifyPin.mockResolvedValueOnce(result);
  for (const digit of ['2', '5', '8', '0']) fireEvent.press(screen.getByText(digit));
  await press('✓');
  await flush();
};
const unlock = () => submitPin({ success: true });
const openApp = async (route = 'Main') => {
  render(
    <AlertProvider>
      <LockedApp route={route} />
      <ConsentPromptHost />
    </AlertProvider>
  );
  await flush();
};
const openUnlockedApp = async () => {
  await openApp();
  await unlock();
  expect(pinPad()).toBeNull();
};
const emitAppState = async (state: string) => {
  await act(async () => {
    [...mockAppStateListeners].forEach(listener => listener(state));
  });
  await flush();
};
/** Uygulama arka planda kilit süresinden uzun kalır ve geri gelir. */
const lock = async () => {
  const leftAt = Date.now();
  const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(leftAt);
  try {
    await emitAppState('background');
    nowSpy.mockReturnValue(leftAt + AUTO_LOCK_MIN_BACKGROUND_MS + 1);
    await emitAppState('active');
  } finally {
    nowSpy.mockRestore();
  }
  expect(pinPad()).not.toBeNull();
};

/** Geri tuşu: son eklenen dinleyiciden başlar, `true` dönen durdurur (React Native davranışı). */
const pressBack = () => act(() => void [...mockBackListeners].reverse().some(listen => listen()));

const pinPad = () => screen.queryByText(/Uygulama Kilitli/);

beforeEach(() => {
  jest.clearAllMocks();
  mockAppStateListeners.length = 0;
  mockBackListeners.length = 0;
  mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue({
    securityEnabled: true,
    securityType: 'pin',
    biometricsEnabled: false,
    lockTimeout: 0,
  });
  mockedSecurity.shouldLockApp.mockResolvedValue(true);
  useConsentStore.setState({ activeUserId: 'kisi-1' });
  useConsentPromptStore.setState({ kind: null });
});

describe('kilitliyken açık pencereler görünmez', () => {
  it('rıza penceresi kapanır; PIN girilince karar verilmemiş hâlde geri gelir', async () => {
    await openUnlockedApp();
    act(() => useConsentPromptStore.setState({ kind: 'ai' }));
    const consentButtons = () => screen.queryAllByText(/izin ver/i).length;
    expect(consentButtons()).toBeGreaterThan(0);

    await lock();
    expect(consentButtons()).toBe(0);
    expect(mockDecideConsent).not.toHaveBeenCalled();
    expect(useConsentPromptStore.getState().kind).toBe('ai');

    await unlock();
    expect(consentButtons()).toBeGreaterThan(0);
  });

  it('formlu pencere kapanır; PIN girilince yazılanlarla geri gelir', async () => {
    await openUnlockedApp();
    await press('Form aç');
    fireEvent.changeText(screen.getByTestId('not'), 'aç karnına');

    await lock();
    expect(screen.queryByTestId('not')).toBeNull();

    await unlock();
    expect(screen.getByTestId('not').props.value).toBe('aç karnına');
  });

  it('onay uyarısı kapanır; yanlış PIN uyarısı onun yerine geçmez', async () => {
    await openUnlockedApp();
    await press('Sil');
    expect(screen.getByText('İlaç silinsin mi?')).toBeTruthy();

    await lock();
    expect(screen.queryByText('İlaç silinsin mi?')).toBeNull();

    await submitPin({ success: false, error: 'Kalan deneme: 4' });
    await press('Tamam');
    await unlock();

    expect(screen.getByText('İlaç silinsin mi?')).toBeTruthy();
    expect(deleteMedicine).not.toHaveBeenCalled();
  });

  it('kilitliyken gelen bakıcı uyarısı PIN girilene kadar bekler', async () => {
    await openApp();
    expect(pinPad()).not.toBeNull();

    act(() => showCaregiverAlert(true));
    expect(screen.queryByText('Hastanız dozu kaçırdı')).toBeNull();

    await unlock();
    expect(screen.getByText('Hastanız dozu kaçırdı')).toBeTruthy();
  });

  it('kilit ayarı okunurken de görünmez', async () => {
    await openUnlockedApp();
    await press('Form aç');
    const settings = await mockedSecurity.resolveEffectiveSecuritySettings();
    mockedSecurity.resolveEffectiveSecuritySettings
      .mockResolvedValueOnce(settings)
      .mockReturnValueOnce(new Promise(() => undefined));

    const leftAt = Date.now();
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(leftAt);
    await emitAppState('background');
    nowSpy.mockReturnValue(leftAt + AUTO_LOCK_MIN_BACKGROUND_MS + 1);
    await emitAppState('active');
    nowSpy.mockRestore();

    expect(pinPad()).toBeNull();
    expect(screen.queryByTestId('not')).toBeNull();
  });
});

// Emülatör: pencere gizliyken geri tuşu onu değil, altındaki ekranı (içindeki formla) kapatıyordu.
// `exitApp` da çözüm değil: Android etkinliği kapatıyor, geri dönünce uygulama baştan açılıyor.
describe('kilit ekranında geri tuşu', () => {
  const leaveScreen = jest.fn(() => true);

  it('alttaki ekranı da uygulamayı da kapatmaz', async () => {
    mockBackListeners.push(leaveScreen);
    await openUnlockedApp();
    await lock();

    pressBack();

    expect(leaveScreen).not.toHaveBeenCalled();
    expect(mockExitApp).not.toHaveBeenCalled();
    expect(pinPad()).not.toBeNull();
  });

  it('kilit açıkken ve alarm çalarken karışmaz', async () => {
    mockBackListeners.push(leaveScreen);
    await openUnlockedApp();
    pressBack();
    expect(leaveScreen).toHaveBeenCalledTimes(1);

    await lock();
    act(() => navigation.navigate('Alarm'));
    pressBack();

    expect(leaveScreen).toHaveBeenCalledTimes(2);
  });
});

describe('PIN ekranının kendi uyarısı', () => {
  it('yanlış PIN uyarısı kilitliyken görünür ve kapatılabilir', async () => {
    await openApp();

    await submitPin({ success: false, error: 'Yanlış PIN. Kalan deneme: 4' });
    expect(screen.getByText('Yanlış PIN. Kalan deneme: 4')).toBeTruthy();

    await press('Tamam');
    expect(screen.queryByText('Yanlış PIN. Kalan deneme: 4')).toBeNull();
    expect(pinPad()).not.toBeNull();
  });

  it('eksik PIN uyarısı kilitliyken görünür', async () => {
    await openApp();

    await press('✓');

    expect(screen.getByText('PIN en az 4 haneli olmalı.')).toBeTruthy();
    expect(mockedSecurity.verifyPin).not.toHaveBeenCalled();
  });
});

describe('kilitliyken çalan alarm', () => {
  it('altta açık kalan pencereler alarmın üstüne çıkmaz', async () => {
    await openUnlockedApp();
    await press('Form aç');
    act(() => showCaregiverAlert(true));
    await lock();

    act(() => navigation.navigate('Alarm'));

    expect(pinPad()).toBeNull();
    expect(screen.getByText('ekran:Alarm')).toBeTruthy();
    expect(screen.queryByTestId('not')).toBeNull();
    expect(screen.queryByText('Hastanız dozu kaçırdı')).toBeNull();
  });

  it('alarmın kendi penceresi PIN`siz açılır ve kullanılır', async () => {
    await openApp('Alarm');

    await press('Atla');
    await press('İlacım bitti / Yanımda yok');
    await press('Atla ve kaydet');

    expect(skipDose).toHaveBeenCalledTimes(1);
  });

  it('alarmın üstüne başka ekran açılırsa alarmın penceresi de gizlenir', async () => {
    await openApp('Alarm');
    await press('Atla');
    expect(screen.getByText('İlacım bitti / Yanımda yok')).toBeTruthy();

    act(() => navigation.navigate('Main'));

    expect(pinPad()).not.toBeNull();
    expect(screen.queryByText('İlacım bitti / Yanımda yok')).toBeNull();
  });
});

it('kilit katmanı kaldırılınca (çıkış) pencereler yeniden açılabilir', async () => {
  await openApp();
  expect(pinPad()).not.toBeNull();
  screen.unmount();

  render(<ModalSheet visible title="Giriş yardımı" onClose={jest.fn()} />);

  expect(screen.getByText('Giriş yardımı')).toBeTruthy();
});
