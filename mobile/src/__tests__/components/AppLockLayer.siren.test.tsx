/**
 * Uygulama kilidi ve acil durum ekranından elle başlatılan siren.
 *
 * Siren kilitliyken de çalıyor; susturan düğmeler ise kilitle birlikte gizlendiği için yanlışlıkla
 * başlatılan siren PIN girilmeden kapatılamıyordu. Kilit ekranı yalnız susturur, uygulamayı açmaz.
 *
 * Kilit katmanı, acil durum penceresi ve uyarı kutusu gerçek; React Native bileşenleri, kapının
 * durumu, ses ve SOS gönderimi taklit.
 */
jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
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
  AccessibilityInfo: { setAccessibilityFocus: jest.fn() },
  findNodeHandle: () => 1,
  Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
  BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
  Linking: { openURL: jest.fn() },
  Vibration: { vibrate: jest.fn(), cancel: jest.fn() },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => (key === 'ok' ? 'Tamam' : key) }),
}));
jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));
jest.mock('../../utils/alarmSoundManager', () => ({
  playAlarmSound: jest.fn().mockResolvedValue(undefined),
  stopAlarmSound: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../services/caregiverService', () => ({ sendEmergencySosToCaregivers: jest.fn() }));

import { act, configure, fireEvent, render, screen } from '@testing-library/react-native';
import { type ComponentProps } from 'react';
import { Vibration } from 'react-native';

import { AppLockLayer } from '../../components/AppLockLayer';
import { EmergencySosModal } from '../../components/common/EmergencySosModal';
import { AlertProvider } from '../../contexts/AlertContext';
import { lightColors } from '../../contexts/ThemeContext';
import { sendEmergencySosToCaregivers } from '../../services/caregiverService';
import { useSirenStore } from '../../stores/sirenStore';
import { playAlarmSound, stopAlarmSound } from '../../utils/alarmSoundManager';

// "Ekranda var mı?" sorusunu soruyoruz; kilit altındaki ekranın işareti sonucu etkilemesin.
configure({ defaultIncludeHiddenElements: true });

type Gate = ComponentProps<typeof AppLockLayer>['gate'];
type GateState = 'open' | 'pin' | 'biometricPrompt' | 'biometricRetry';
const handlePinVerify = jest.fn();
const gateIn = (state: GateState): Gate => ({
  securityCheckComplete: state === 'open',
  showPinEntry: state === 'pin',
  showBiometricRetry: state === 'biometricRetry',
  retryBiometrics: jest.fn(),
  pinInput: '',
  setPinInput: jest.fn(),
  securitySettings: null,
  handlePinVerify,
  handlePinCancel: jest.fn(),
  pinError: null,
  dismissPinError: jest.fn(),
});

const ignoreCanAsk = () => undefined;
const app = (state: GateState) => (
  <AlertProvider>
    <AppLockLayer gate={gateIn(state)} activeRouteName="Main" onCanAskChange={ignoreCanAsk}>
      <EmergencySosModal
        visible
        onClose={jest.fn()}
        userId="hasta-1"
        colors={lightColors}
        language="tr"
      />
    </AppLockLayer>
  </AlertProvider>
);
const show = (state: GateState) => screen.rerender(app(state));
const press = (text: string) => fireEvent.press(screen.getByText(text));

const pinPad = () => screen.queryByText(/Uygulama Kilitli/);
const sirenBox = () => screen.queryByText('🔊 Panik Sireni Aktif');
const stopOnLockScreen = () => screen.queryByText('Sireni sustur');

beforeEach(() => {
  jest.clearAllMocks();
  useSirenStore.setState({ isPlaying: false });
  render(app('open'));
});

it('siren kilit ekranından PIN girilmeden susturulur; uygulama kilitli kalır', () => {
  press('Sesli siren çal');
  expect(playAlarmSound).toHaveBeenCalledWith(100, 'urgent_alert', true);
  expect(stopOnLockScreen()).toBeNull();

  show('pin');
  expect(stopAlarmSound).not.toHaveBeenCalled();
  press('Sireni sustur');

  expect(stopAlarmSound).toHaveBeenCalledTimes(1);
  expect(Vibration.cancel).toHaveBeenCalledTimes(1);
  expect(stopOnLockScreen()).toBeNull();
  expect(pinPad()).not.toBeNull();
  expect(handlePinVerify).not.toHaveBeenCalled();
});

it.each(['biometricPrompt', 'biometricRetry'] as const)(
  'parmak izi beklenirken de susturulur (%s)',
  state => {
    press('Sesli siren çal');
    show(state);
    press('Sireni sustur');
    expect(stopAlarmSound).toHaveBeenCalledTimes(1);
  }
);

it('siren çalmıyorken kilit ekranında düğme yoktur', () => {
  show('pin');
  expect(pinPad()).not.toBeNull();
  expect(stopOnLockScreen()).toBeNull();
});

it('kilit açılınca susmuş sirenin kutusu geri gelmez, siren yeniden başlatılabilir', () => {
  press('Sesli siren çal');
  expect(sirenBox()).not.toBeNull();
  show('pin');
  press('Sireni sustur');

  show('open');
  expect(sirenBox()).toBeNull();
  press('Sesli siren çal');
  expect(playAlarmSound).toHaveBeenCalledTimes(2);
});

it('susturulmayan sirenin kutusu kilit açılınca geri gelir', () => {
  press('Sesli siren çal');
  show('pin');
  show('open');
  expect(sirenBox()).not.toBeNull();
  press('Sireni Sustur');
  expect(stopAlarmSound).toHaveBeenCalledTimes(1);
});

it('sirenin yerini alan "SOS ulaşmadı" uyarısı susturunca kaybolmaz', async () => {
  let answerSos: (result: object) => void = () => undefined;
  (sendEmergencySosToCaregivers as jest.Mock).mockReturnValue(
    new Promise(resolve => {
      answerSos = resolve;
    })
  );
  press('Yakınlarıma acil bildirim gönder');
  press('Sesli siren çal');
  await act(async () => answerSos({ reason: 'unconfirmed' }));
  expect(screen.queryByText('SOS Ulaşmamış Olabilir')).not.toBeNull();

  show('pin');
  press('Sireni sustur');
  show('open');
  expect(screen.queryByText('SOS Ulaşmamış Olabilir')).not.toBeNull();
});
