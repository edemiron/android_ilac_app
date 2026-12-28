/**
 * Uygulama kilidi açıkken doz alarmı.
 *
 * PIN katmanı çalan alarmın üstünde kalıyordu: ses çalıyor, "Aldım / Ertele" düğmeli bildirimler
 * kapanıyor, kullanıcı PIN girmeden alarmı yanıtlayamıyordu. Alarm artık PIN istemez; ama alarm
 * yoluyla uygulamanın başka hiçbir ekranı PIN'siz açılmamalı.
 *
 * Gezinme ve kapı gerçek; yalnız React Native bileşenleri ve güvenlik deposu taklit.
 */
/* global __dirname */
import fs from 'fs';
import path from 'path';
import React, { useEffect, useState } from 'react';

const mockAppStateListeners: Array<(state: string) => void> = [];
jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
    absoluteFillObject: {},
  },
  Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
  I18nManager: { getConstants: () => ({ isRTL: false }) },
  BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
  Linking: {
    getInitialURL: () => Promise.resolve(null),
    addEventListener: () => ({ remove: () => undefined }),
  },
  Animated: {},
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
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
jest.mock('../../contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'tr' }) }));
jest.mock('../../contexts/ThemeContext', () => ({ useTheme: () => ({ colors: {} }) }));
// PIN uyarısının görünmesi `AppLockLayer.windows.test.tsx` içinde sınanır.
jest.mock('../../components/common/CustomAlert', () => ({
  __esModule: true,
  default: 'CustomAlert',
}));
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

import {
  BaseNavigationContainer,
  createNavigationContainerRef,
  createNavigatorFactory,
  StackRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import { act, configure, fireEvent, render, screen } from '@testing-library/react-native';

import { AppLockLayer, AppLockScreen } from '../../components/AppLockLayer';
import { AUTO_LOCK_MIN_BACKGROUND_MS, useSecurityGate } from '../../hooks/useSecurityGate';
import { isDeviceLocked } from '../../utils/notifications/nativeAlarm';
import * as security from '../../utils/security';

// Kilit altındaki ekranlar ekran okuyucuya kapalıdır ve sorgular öyle ögeleri varsayılan olarak
// atlar. Buradaki sorgular "ekran kurulu mu, örtülü mü" diye bakar; okunabilirliği `isReadable` ölçer.
configure({ defaultIncludeHiddenElements: true });

const mockedSecurity = security as jest.Mocked<typeof security>;
const mockIsDeviceLocked = isDeviceLocked as jest.Mock;
const PIN_SETTINGS = {
  securityEnabled: true,
  securityType: 'pin' as const,
  biometricsEnabled: false,
  lockTimeout: 0,
};
const BIOMETRIC_SETTINGS = {
  ...PIN_SETTINGS,
  securityType: 'biometric' as const,
  biometricsEnabled: true,
};

// --- App.tsx'teki kök Stack'in yerine geçen en küçük yığın ------------------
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
const SCREENS = ['Main', 'Alarm', 'Security'];
/** Kurulan ekranlar; kilit açılıp kapanırken ekran yeniden kurulursa adı ikinci kez eklenir. */
const mountedScreens: string[] = [];
const screenOf = (name: string) => () => {
  useEffect(() => {
    mountedScreens.push(name);
  }, []);
  return React.createElement('Text', null, `ekran:${name}`);
};
const components = Object.fromEntries(SCREENS.map(name => [name, screenOf(name)]));

const navigation = createNavigationContainerRef<any>();

function TestApp({ routes }: { routes: string[] }) {
  const [canAsk, setCanAsk] = useState(false);
  const gate = useSecurityGate({ canAsk });
  return (
    <BaseNavigationContainer
      ref={navigation}
      initialState={{ index: routes.length - 1, routes: routes.map(name => ({ name })) }}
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
        screenLayout={({ route, children }: any) => (
          <AppLockScreen gate={gate} routeName={route.name}>
            {children}
          </AppLockScreen>
        )}
      >
        {SCREENS.map(name => (
          <Stack.Screen key={name} name={name} component={components[name]} />
        ))}
      </Stack.Navigator>
    </BaseNavigationContainer>
  );
}

const flush = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 10));
  });
const openApp = async (...routes: string[]) => {
  render(<TestApp routes={routes} />);
  await flush();
};
const emitAppState = async (state: string) => {
  await act(async () => {
    [...mockAppStateListeners].forEach(listener => listener(state));
  });
  await flush();
};
const enterPin = async () => {
  mockedSecurity.verifyPin.mockResolvedValueOnce({ success: true });
  for (const digit of ['2', '5', '8', '0']) fireEvent.press(screen.getByText(digit));
  await act(async () => {
    fireEvent.press(screen.getByText('✓'));
  });
  await flush();
};
/** AlarmScreen'in kapanış yolu: `closeAlarmScreen` yığını Main ile sıfırlar. */
const closeAlarm = () => act(() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] }));

const pinPad = () => screen.queryByText(/Uygulama Kilitli/);
const spinner = () => screen.UNSAFE_queryByType('ActivityIndicator' as any);
const isCovered = () => pinPad() !== null || spinner() !== null;
/** Kendi içinde örtülü ekran sayısı (alarm açılırken altta kalan ekranlar). */
const coveredScreens = () => screen.queryAllByTestId('app-lock-screen-cover').length;
/** Ekran okuyucu bu metne ulaşabiliyor mu? */
const isReadable = (text: string) =>
  screen.queryByText(text, { includeHiddenElements: false }) !== null;
/** Ekran çiziliyor mu, yoksa bir üst öge onu saydam mı yapıyor? */
const isDrawn = (text: string) => {
  for (let node = screen.getByText(text).parent; node; node = node.parent) {
    if ([node.props.style].flat().some(style => style && style.opacity === 0)) return false;
  }
  return true;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockAppStateListeners.length = 0;
  mountedScreens.length = 0;
  mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(PIN_SETTINGS);
  mockedSecurity.authenticateWithBiometrics.mockResolvedValue({ success: false });
  mockedSecurity.shouldLockApp.mockResolvedValue(true);
  mockedSecurity.cancelBiometricPrompt.mockResolvedValue(undefined);
  mockIsDeviceLocked.mockResolvedValue(false);
});

describe('kilit açıkken çalan alarm yanıtlanabilir', () => {
  it('soğuk açılış: alarmla açılan uygulamada PIN alarmı örtmez', async () => {
    await openApp('Alarm');

    expect(screen.getByText('ekran:Alarm')).toBeTruthy();
    expect(isCovered()).toBe(false);
  });

  it('kilit ayarı okunurken bekleme katmanı da alarmı örtmez', async () => {
    mockedSecurity.resolveEffectiveSecuritySettings.mockReturnValue(new Promise(() => undefined));
    await openApp('Alarm');

    expect(isCovered()).toBe(false);
  });

  it('PIN ekranı açıkken gelen alarm öne çıkar', async () => {
    await openApp('Main');
    expect(pinPad()).not.toBeNull();

    act(() => navigation.navigate('Alarm'));

    expect(isCovered()).toBe(false);
  });

  it('arka planda kilit süresi dolunca da alarm örtülmez', async () => {
    const nowSpy = jest.spyOn(Date, 'now');
    try {
      await openApp('Main');
      await enterPin();
      expect(isCovered()).toBe(false);

      const leftAt = Date.now();
      nowSpy.mockReturnValue(leftAt);
      await emitAppState('background');
      act(() => navigation.navigate('Alarm'));
      nowSpy.mockReturnValue(leftAt + AUTO_LOCK_MIN_BACKGROUND_MS + 1);
      await emitAppState('active');

      expect(isCovered()).toBe(false);

      closeAlarm();
      expect(isCovered()).toBe(true);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('biyometrik istem alarmın üstüne açılmaz, alarm kapanınca sorulur', async () => {
    mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(BIOMETRIC_SETTINGS);
    await openApp('Alarm');
    expect(mockedSecurity.authenticateWithBiometrics).not.toHaveBeenCalled();

    closeAlarm();
    expect(isCovered()).toBe(true);
    await flush();

    expect(mockedSecurity.authenticateWithBiometrics).toHaveBeenCalledTimes(1);
    expect(pinPad()).not.toBeNull();
  });
});

describe('kilit alarm yoluyla atlatılamaz', () => {
  it('alarm kapanınca uygulama kilitlidir ve PIN ister', async () => {
    await openApp('Alarm');

    closeAlarm();
    // Beklemeden: ana ekran bir an bile kilitsiz kalmamalı.
    expect(isCovered()).toBe(true);
    await flush();

    expect(pinPad()).not.toBeNull();
    await enterPin();
    expect(isCovered()).toBe(false);
  });

  it('geri tuşuyla alarmdan çıkınca da kilitlidir', async () => {
    await openApp('Main', 'Alarm');
    expect(isCovered()).toBe(false);

    act(() => navigation.goBack());

    expect(isCovered()).toBe(true);
  });

  // Emülatör kaydı: PIN katmanı kalkıyor, Android alarm ekranını ~280 ms sonra yerleştiriyordu;
  // arada ana ekrandaki ilaçlar görünüyordu.
  it('alarm açılırken altındaki ekran PIN`siz görünmez', async () => {
    await openApp('Main');

    act(() => navigation.navigate('Alarm'));

    expect(isCovered()).toBe(false);
    expect(coveredScreens()).toBe(1);
  });

  it('PIN girilince ekranların örtüsü kalkar, alarm hiç örtülmez', async () => {
    await openApp('Alarm');
    expect(coveredScreens()).toBe(0);

    closeAlarm();
    await flush();
    expect(coveredScreens()).toBe(1);

    await enterPin();
    expect(coveredScreens()).toBe(0);
  });

  it('alarmın üstüne açılan başka bir ekran kilitlidir', async () => {
    await openApp('Alarm');

    act(() => navigation.navigate('Security'));

    expect(screen.getByText('ekran:Security')).toBeTruthy();
    expect(isCovered()).toBe(true);
  });

  it('alarm açıkken arka plana gidip dönmek kilidi açmaz', async () => {
    await openApp('Alarm');
    await emitAppState('background');
    await emitAppState('active');

    closeAlarm();
    await flush();

    expect(pinPad()).not.toBeNull();
    expect(mockedSecurity.updateLastActiveTime).not.toHaveBeenCalled();
  });

  it('alarmdan sonra yanlış PIN kapıyı açmaz', async () => {
    await openApp('Alarm');
    closeAlarm();
    await flush();

    mockedSecurity.verifyPin.mockResolvedValueOnce({ success: false, error: 'Yanlış PIN' });
    for (const digit of ['1', '1', '1', '1']) fireEvent.press(screen.getByText(digit));
    await act(async () => {
      fireEvent.press(screen.getByText('✓'));
    });

    expect(pinPad()).not.toBeNull();
  });

  it('alarmsız açılışta her ekran kilitlidir', async () => {
    for (const name of ['Main', 'Security']) {
      const { unmount } = render(<TestApp routes={[name]} />);
      expect(isCovered()).toBe(true);
      await flush();
      expect(pinPad()).not.toBeNull();
      unmount();
    }
  });
});

// Emülatör: PIN ekranı açıkken `uiautomator dump` ana ekranın yazılarını listeliyordu; katman
// yalnız görsel olarak örtüyor, TalkBack altındaki ekranı okuyabiliyordu.
describe('kilitliyken alttaki ekranlar ekran okuyucuya kapalıdır', () => {
  it('PIN ekranı açıkken alttaki ekran okunamaz, PIN tuşları okunur', async () => {
    await openApp('Main');

    expect(isReadable('ekran:Main')).toBe(false);
    for (const key of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '✓']) {
      expect(isReadable(key)).toBe(true);
    }
  });

  // Emülatör: bazı hizmetler (`uiautomator dump` gibi) okunmaz işaretli ögeleri de listeler;
  // Android yalnız çizilmeyen ögeyi "kullanıcıya görünmüyor" sayar.
  it('PIN ekranı açıkken alttaki ekran çizilmez, PIN girilince ve alarmda çizilir', async () => {
    await openApp('Main');
    expect(isDrawn('ekran:Main')).toBe(false);
    expect(isDrawn('5')).toBe(true);

    act(() => navigation.navigate('Alarm'));
    expect(isDrawn('ekran:Alarm')).toBe(true);

    closeAlarm();
    await enterPin();
    expect(isDrawn('ekran:Main')).toBe(true);
  });

  it('kilit ayarı okunurken de alttaki ekran okunamaz', async () => {
    mockedSecurity.resolveEffectiveSecuritySettings.mockReturnValue(new Promise(() => undefined));
    await openApp('Main');

    expect(isReadable('ekran:Main')).toBe(false);
  });

  it('PIN girilince ekran yeniden kurulmadan okunur', async () => {
    await openApp('Main');
    await enterPin();

    expect(isReadable('ekran:Main')).toBe(true);
    expect(mountedScreens).toEqual(['Main']);
  });

  it('çalan alarm okunur, kapanınca altından gelen ekran okunamaz', async () => {
    await openApp('Main', 'Alarm');
    expect(isReadable('ekran:Alarm')).toBe(true);

    act(() => navigation.goBack());

    expect(isReadable('ekran:Main')).toBe(false);
  });

  it('kilit kapalıyken her ekran okunur', async () => {
    mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(null as any);
    await openApp('Main');

    expect(isReadable('ekran:Main')).toBe(true);
  });
});

describe('doğrulama penceresi çalan alarmı kapatmaz', () => {
  const prompt = mockedSecurity.authenticateWithBiometrics;
  const wait = (ms: number) =>
    act(async () => {
      await new Promise(resolve => setTimeout(resolve, ms));
    });
  /** Gerçek pencere gibi: kullanıcı ya da uygulama kapatana kadar yanıt dönmez. */
  const openPrompt = () => {
    let close: (result: { success: boolean }) => void = () => undefined;
    prompt.mockImplementationOnce(() => new Promise(resolve => (close = resolve)));
    return {
      answer: (result: { success: boolean }) => act(async () => close(result)),
      cancel: async () => close({ success: false }),
    };
  };

  beforeEach(() => {
    mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(BIOMETRIC_SETTINGS);
  });

  it('pencere açıkken alarm çalarsa pencere kapanır, alarm kapanınca yeniden sorulur', async () => {
    const firstPrompt = openPrompt();
    mockedSecurity.cancelBiometricPrompt.mockImplementationOnce(firstPrompt.cancel);
    await openApp('Main');
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(mockedSecurity.cancelBiometricPrompt).not.toHaveBeenCalled();

    act(() => navigation.navigate('Alarm'));
    await flush();
    expect(mockedSecurity.cancelBiometricPrompt).toHaveBeenCalled();
    expect(prompt).toHaveBeenCalledTimes(1);

    const nextPrompt = openPrompt();
    closeAlarm();
    await flush();
    // Kapatılan pencere kullanıcının başarısızlığı sayılmaz: PIN değil, parmak izi sorulur.
    expect(prompt).toHaveBeenCalledTimes(2);
    expect(pinPad()).toBeNull();
    expect(isCovered()).toBe(true);

    await nextPrompt.answer({ success: true });
    expect(isCovered()).toBe(false);
  });

  it('alarm, iptalin yanıtı gelmeden kapanırsa PIN istenmez, yeniden sorulur', async () => {
    const firstPrompt = openPrompt();
    await openApp('Main');
    act(() => navigation.navigate('Alarm'));
    closeAlarm();

    openPrompt();
    await firstPrompt.answer({ success: false });
    await flush();

    expect(prompt).toHaveBeenCalledTimes(2);
    expect(pinPad()).toBeNull();
  });

  it('pencere alarmdan sonra belirirse de kapatılır', async () => {
    const latePrompt = openPrompt();
    // İlk iptal boşa gider: sistem pencereyi henüz çizmemiştir.
    mockedSecurity.cancelBiometricPrompt
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(latePrompt.cancel);
    await openApp('Main');

    act(() => navigation.navigate('Alarm'));
    await wait(400);
    expect(mockedSecurity.cancelBiometricPrompt).toHaveBeenCalledTimes(2);

    // Pencere kapandı; artık uğraşılmaz.
    await wait(400);
    expect(mockedSecurity.cancelBiometricPrompt).toHaveBeenCalledTimes(2);
  });

  it('telefon kilitliyken sorulmaz, telefon açılınca parmak izi sorulur', async () => {
    mockIsDeviceLocked.mockResolvedValue(true);
    await openApp('Alarm');
    closeAlarm();
    await emitAppState('background');
    expect(prompt).not.toHaveBeenCalled();

    // Kilit ekranı uygulama öne geldikten sonra da bir an kilitli görünebilir.
    await emitAppState('active');
    expect(prompt).not.toHaveBeenCalled();
    expect(isCovered()).toBe(true);

    mockIsDeviceLocked.mockResolvedValue(false);
    openPrompt();
    await wait(700);
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(pinPad()).toBeNull();
  });

  it('pencere açıkken telefon kilitlenirse PIN istenmez, yeniden sorulur', async () => {
    const firstPrompt = openPrompt();
    await openApp('Main');

    mockIsDeviceLocked.mockResolvedValue(true);
    await emitAppState('background');
    await firstPrompt.answer({ success: false });
    await flush();
    expect(pinPad()).toBeNull();
    expect(isCovered()).toBe(true);

    mockIsDeviceLocked.mockResolvedValue(false);
    openPrompt();
    await emitAppState('active');
    expect(prompt).toHaveBeenCalledTimes(2);
  });

  it('uygulama arka plandayken sorulmaz', async () => {
    let finishReading: (value: typeof BIOMETRIC_SETTINGS) => void = () => undefined;
    mockedSecurity.resolveEffectiveSecuritySettings.mockReturnValue(
      new Promise(resolve => (finishReading = resolve))
    );
    await openApp('Main');
    await emitAppState('background');
    await act(async () => finishReading(BIOMETRIC_SETTINGS));
    await flush();
    expect(prompt).not.toHaveBeenCalled();

    await emitAppState('active');
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('kullanıcının kapattığı pencere yeniden açılmaz, PIN istenir', async () => {
    await openApp('Main');
    await flush();

    expect(prompt).toHaveBeenCalledTimes(1);
    expect(pinPad()).not.toBeNull();
  });
});

// Kod okuması: `securityType: 'biometric'` seçen kişinin PIN'i yoktur. Pencereyi kendisi kapatınca
// PIN ekranı açılıyor, girilecek PIN olmadığı için uygulama kapatılıp açılmadan girilemiyordu.
describe('yalnız parmak izi kullanan, PIN`i olmayan kişi', () => {
  const prompt = mockedSecurity.authenticateWithBiometrics;
  const retryButton = () => screen.queryByText('Parmak iziyle aç');
  const pressRetry = async () => {
    await act(async () => {
      fireEvent.press(screen.getByText('Parmak iziyle aç'));
    });
    await flush();
  };

  beforeEach(() => {
    mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(BIOMETRIC_SETTINGS);
    mockedSecurity.isPinSet.mockResolvedValue(false);
  });

  it('pencereyi kapatınca PIN istenmez, yeniden deneme sunulur ve uygulama kilitli kalır', async () => {
    await openApp('Main');

    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Parmak iziyle aç')).not.toBeNull();
    expect(screen.queryByText('✓')).toBeNull();
    expect(isReadable('ekran:Main')).toBe(false);
    expect(coveredScreens()).toBe(1);
  });

  it('yeniden denemede parmak izi doğrulanırsa uygulama açılır', async () => {
    await openApp('Main');
    prompt.mockResolvedValueOnce({ success: true });

    await pressRetry();

    expect(prompt).toHaveBeenCalledTimes(2);
    expect(retryButton()).toBeNull();
    expect(coveredScreens()).toBe(0);
    expect(isReadable('ekran:Main')).toBe(true);
    expect(mockedSecurity.updateLastActiveTime).toHaveBeenCalled();
  });

  it('her başarısız denemeden sonra yeniden denenebilir, uygulama açılmaz', async () => {
    await openApp('Main');

    await pressRetry();
    await pressRetry();

    expect(prompt).toHaveBeenCalledTimes(3);
    expect(retryButton()).not.toBeNull();
    expect(coveredScreens()).toBe(1);
    expect(mockedSecurity.updateLastActiveTime).not.toHaveBeenCalled();
  });

  it('pencere kendiliğinden yeniden açılmaz; kişi isteyince açılır', async () => {
    await openApp('Main');
    await emitAppState('background');
    await emitAppState('active');

    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('yeniden deneme ekranı da çalan alarmı örtmez, alarm kapanınca geri gelir', async () => {
    await openApp('Main');

    act(() => navigation.navigate('Alarm'));
    expect(retryButton()).toBeNull();
    expect(coveredScreens()).toBe(1);

    closeAlarm();
    expect(retryButton()).not.toBeNull();
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('parmak izinin yanında PIN`i de olan kişiden eskisi gibi PIN istenir', async () => {
    mockedSecurity.isPinSet.mockResolvedValue(true);
    await openApp('Main');

    expect(retryButton()).toBeNull();
    expect(screen.queryByText('✓')).not.toBeNull();
    await enterPin();
    expect(isCovered()).toBe(false);
  });
});

it('kilit kapalıyken alarm öncesi ve sonrası hiçbir katman çıkmaz', async () => {
  mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(null as any);
  await openApp('Alarm');
  expect(isCovered()).toBe(false);

  closeAlarm();

  expect(isCovered()).toBe(false);
});

describe('App.tsx bağlantısı', () => {
  const app = fs.readFileSync(path.resolve(__dirname, '../../../App.tsx'), 'utf8');

  it('kilit katmanı kök Stack`in layout`unda, açık ekrana göre çizilir', () => {
    expect(app).toMatch(
      /<Stack\.Navigator\s+layout=\{\(\{ state, children \}\) => \(\s+<AppLockLayer/
    );
    expect(app).toContain('activeRouteName={state.routes[state.index]?.name}');
    expect(app).toContain('useSecurityGate({ canAsk: canAskForUnlock })');
  });

  it('alarm dışındaki ekranlar kilitliyken kendi içinde de örtülür', () => {
    expect(app).toMatch(
      /screenLayout=\{\(\{ route, children \}\) => \(\s+<AppLockScreen gate=\{securityGate\} routeName=\{route\.name\}>/
    );
  });
});
