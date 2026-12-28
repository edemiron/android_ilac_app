/**
 * Uygulama kilidi ve bakıcıya gelen SOS çağrısı.
 *
 * SOS, çalan alarm gibi PIN'siz görünür: sireni kilitliyken de çalıyor, bakıcı PIN girmeden ne
 * hastayı arayabiliyor ne sesi susturabiliyordu. Aynı pencerenin "ilaç alındı / atlandı"
 * bildirimleri acil değildir, PIN bekler.
 *
 * Kapı, kilit katmanı ve SOS penceresi gerçek; React Native bileşenleri, güvenlik deposu, uyarının
 * kaynağı ve telefon numarasının okunması taklit.
 */
import { useState } from 'react';

const mockOpenURL = jest.fn();
jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  StatusBar: 'StatusBar',
  TouchableOpacity: 'TouchableOpacity',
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
  Dimensions: { get: () => ({ width: 360, height: 800 }) },
  BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
  Linking: { openURL: (url: string) => mockOpenURL(url) },
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
}));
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
jest.mock('../../hooks/useHaptics', () => {
  const haptics = { trigger: jest.fn() };
  return { useHaptics: () => haptics };
});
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
jest.mock('../../utils/notifications/nativeAlarm', () => ({
  isDeviceLocked: jest.fn().mockResolvedValue(false),
}));
jest.mock('../../utils/notifications/wake', () => ({
  setSosModalVisible: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../services/caregiverService', () => ({ getPatientPhoneNumber: jest.fn() }));

type LiveAlert = { patientId: string; patientName: string; status: string };
let mockActiveAlert: LiveAlert | null = null;
const mockAlertListeners = new Set<(data: LiveAlert | null) => void>();
const mockEmitAlert = (data: LiveAlert | null) => {
  mockActiveAlert = data;
  mockAlertListeners.forEach(listener => listener(data));
};
jest.mock('../../services/caregiverLiveAlertService', () => ({
  getCurrentActiveAlert: () => mockActiveAlert,
  markAlertDismissed: jest.fn(),
  clearCurrentActiveAlert: () => mockEmitAlert(null),
  subscribeToLiveCaregiverAlerts: (listener: (data: LiveAlert | null) => void) => {
    mockAlertListeners.add(listener);
    return () => mockAlertListeners.delete(listener);
  },
}));

import { act, configure, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AppLockLayer } from '../../components/AppLockLayer';
import { useSecurityGate } from '../../hooks/useSecurityGate';
import { CaregiverFullScreenAlertModal } from '../../screens/CaregiverScreen/components/CaregiverFullScreenAlertModal';
import { getPatientPhoneNumber } from '../../services/caregiverService';
import { setSosModalVisible } from '../../utils/notifications/wake';
import * as security from '../../utils/security';

// "Ekranda var mı?" sorusunu soruyoruz; pencereler ekran okuyucu işaretinden etkilenmez.
configure({ defaultIncludeHiddenElements: true });

const mockedSecurity = security as jest.Mocked<typeof security>;
const mockPhoneNumber = getPatientPhoneNumber as jest.Mock;

/** App.tsx'teki yerleşim: bakıcı penceresi kök Stack'in ve kilit katmanının dışında. */
function LockedApp() {
  const [canAsk, setCanAsk] = useState(false);
  const gate = useSecurityGate({ canAsk });
  return (
    <>
      <AppLockLayer gate={gate} activeRouteName="Main" onCanAskChange={setCanAsk}>
        <Text>İlaçlarım</Text>
      </AppLockLayer>
      <CaregiverFullScreenAlertModal />
    </>
  );
}

const flush = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 10));
  });
const openApp = async () => {
  render(<LockedApp />);
  await flush();
};
const press = async (text: string) => {
  await act(async () => {
    fireEvent.press(screen.getByText(text));
  });
  await flush();
};
const alertFor = (status: string): LiveAlert => ({
  patientId: 'hasta-1',
  patientName: 'Enes',
  status,
});
const receive = async (status: string) => {
  act(() => mockEmitAlert(alertFor(status)));
  await flush();
};

const pinPad = () => screen.queryByText(/Uygulama Kilitli/);
const sosWindow = () => screen.queryByText(/ACİL DURUM ÇAĞRISI/);

const lockWith = (securityType: 'pin' | 'biometric') =>
  mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue({
    securityEnabled: true,
    securityType,
    biometricsEnabled: securityType === 'biometric',
    lockTimeout: 0,
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockActiveAlert = null;
  mockAlertListeners.clear();
  mockOpenURL.mockResolvedValue(true);
  lockWith('pin');
});

describe('kilitliyken gelen bakıcı çağrısı', () => {
  it('SOS PIN girilmeden görünür; altında PIN ekranı durur', async () => {
    await openApp();
    expect(pinPad()).not.toBeNull();

    await receive('sos');

    expect(sosWindow()).not.toBeNull();
    expect(pinPad()).not.toBeNull();
  });

  it('SOS kapatılınca uygulama açılmaz, PIN istenir', async () => {
    await openApp();
    await receive('sos');
    await press('Bildirimi kapat');

    expect(sosWindow()).toBeNull();
    expect(pinPad()).not.toBeNull();
    expect(mockedSecurity.updateLastActiveTime).not.toHaveBeenCalled();
  });

  it('SOS`tan hasta PIN girilmeden aranır', async () => {
    mockPhoneNumber.mockResolvedValue('+905550000000');
    await openApp();
    await receive('sos');
    await press('Hastayı hemen ara');

    expect(mockOpenURL).toHaveBeenCalledWith('tel:+905550000000');
    expect(pinPad()).not.toBeNull();
  });

  it.each([
    ['taken', 'Harika Haber!'],
    ['skipped', '⚠️ İlaç Atlandı'],
  ])('acil olmayan bildirim (%s) PIN bekler', async (status, title) => {
    await openApp();
    await receive(status);
    expect(screen.queryByText(title)).toBeNull();

    mockedSecurity.verifyPin.mockResolvedValueOnce({ success: true });
    for (const digit of ['2', '5', '8', '0']) fireEvent.press(screen.getByText(digit));
    await press('✓');
    expect(screen.queryByText(title)).not.toBeNull();
  });
});

describe('aranacak numara yoksa', () => {
  beforeEach(() => mockPhoneNumber.mockResolvedValue(null));

  it('nedeni kilitliyken de görünür', async () => {
    await openApp();
    await receive('sos');
    await press('Hastayı hemen ara');

    expect(screen.queryByText('Telefon Numarası Yok')).not.toBeNull();
    expect(mockOpenURL).not.toHaveBeenCalled();

    await press('Tamam');
    expect(screen.queryByText('Telefon Numarası Yok')).toBeNull();
    expect(pinPad()).not.toBeNull();
  });

  // Bırakılırsa uygulama telefonun kilit ekranının arkasına düşer ve uyarı okunmadan kaybolur.
  it('uyarı kapanana kadar telefonun kilit ekranının üstünde kalır', async () => {
    const calls = () => (setSosModalVisible as jest.Mock).mock.calls.map(([visible]) => visible);
    await openApp();
    await receive('sos');
    await press('Hastayı hemen ara');
    expect(calls()).toEqual([true]);

    await press('Tamam');
    expect(calls()).toEqual([true, false]);
  });
});

// Sistemin parmak izi penceresi uygulamanın her penceresini örter.
describe('parmak izi penceresi SOS`u örtmez', () => {
  let answerPrompt: (result: { success: boolean }) => void;
  beforeEach(() => {
    lockWith('biometric');
    mockedSecurity.authenticateWithBiometrics.mockImplementation(
      () =>
        new Promise(resolve => {
          answerPrompt = resolve;
        })
    );
    mockedSecurity.cancelBiometricPrompt.mockImplementation(async () =>
      answerPrompt({ success: false })
    );
  });
  const promptCount = () => mockedSecurity.authenticateWithBiometrics.mock.calls.length;

  it('uygulama SOS ile açılırsa SOS kapanana kadar sorulmaz', async () => {
    mockActiveAlert = alertFor('sos');
    await openApp();
    expect(sosWindow()).not.toBeNull();
    expect(promptCount()).toBe(0);

    await press('Bildirimi kapat');
    expect(promptCount()).toBe(1);
  });

  it('pencere açıkken SOS gelirse kapanır; SOS kapanınca PIN değil parmak izi sorulur', async () => {
    await openApp();
    expect(promptCount()).toBe(1);

    await receive('sos');
    expect(mockedSecurity.cancelBiometricPrompt).toHaveBeenCalled();
    expect(promptCount()).toBe(1);

    await press('Bildirimi kapat');
    expect(promptCount()).toBe(2);
    expect(pinPad()).toBeNull();
  });

  it('hasta aranırken ve numara yok uyarısı açıkken sorulmaz', async () => {
    let resolvePhone: (phone: string | null) => void = () => undefined;
    mockPhoneNumber.mockReturnValue(
      new Promise(resolve => {
        resolvePhone = resolve;
      })
    );
    mockActiveAlert = alertFor('sos');
    await openApp();
    await press('Hastayı hemen ara');
    expect(promptCount()).toBe(0);

    await act(async () => resolvePhone(null));
    await flush();
    expect(promptCount()).toBe(0);

    await press('Tamam');
    expect(promptCount()).toBe(1);
  });

  it('acil olmayan bildirim parmak izini bekletmez', async () => {
    mockActiveAlert = alertFor('taken');
    await openApp();
    expect(promptCount()).toBe(1);
  });
});
