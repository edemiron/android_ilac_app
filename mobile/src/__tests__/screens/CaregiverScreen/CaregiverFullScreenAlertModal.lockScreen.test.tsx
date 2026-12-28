/**
 * SOS penceresi kilit ekranının üstünde açılır; kapanınca native bayraklar bırakılmalı, yoksa
 * uygulama kilitli telefonda görünür kalır (gizlilik) ve ekranı açık tutar.
 */
import { act, fireEvent, render } from '@testing-library/react-native';
import { CaregiverFullScreenAlertModal } from '../../../screens/CaregiverScreen/components/CaregiverFullScreenAlertModal';
import { getPatientPhoneNumber } from '../../../services/caregiverService';
import { setSosModalVisible } from '../../../utils/notifications/wake';

jest.mock('react-native', () => ({
  StyleSheet: { create: <T,>(styles: T): T => styles, flatten: <T,>(styles: T): T => styles },
  Platform: { OS: 'android' },
  Dimensions: { get: () => ({ width: 390, height: 844 }) },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  StatusBar: 'StatusBar',
  Linking: { openURL: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../components/common/CustomAlert', () => ({
  __esModule: true,
  default: 'CustomAlert',
}));
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));
jest.mock('../../../hooks/useHaptics', () => {
  const haptics = { trigger: jest.fn() };
  return { useHaptics: () => haptics };
});
jest.mock('../../../services/caregiverService', () => ({ getPatientPhoneNumber: jest.fn() }));
jest.mock('../../../utils/notifications/wake', () => ({
  setSosModalVisible: jest.fn().mockResolvedValue(undefined),
}));

type Listener = (data: object | null) => void;
const mockListeners = new Set<Listener>();
jest.mock('../../../services/caregiverLiveAlertService', () => ({
  getCurrentActiveAlert: () => null,
  markAlertDismissed: jest.fn(),
  clearCurrentActiveAlert: () => mockListeners.forEach(l => l(null)),
  subscribeToLiveCaregiverAlerts: (l: Listener) => {
    mockListeners.add(l);
    return () => mockListeners.delete(l);
  },
}));

const emit = (status: string) =>
  act(() => mockListeners.forEach(l => l({ patientId: 'p1', patientName: 'Enes', status })));
const calls = () => (setSosModalVisible as jest.Mock).mock.calls.map(([visible]) => visible);

describe('CaregiverFullScreenAlertModal — kilit ekranı penceresi', () => {
  beforeEach(() => {
    mockListeners.clear();
    (setSosModalVisible as jest.Mock).mockClear();
  });

  it('SOS kapatılınca pencere bırakılır', () => {
    const { UNSAFE_getByType } = render(<CaregiverFullScreenAlertModal />);
    emit('sos');
    expect(calls()).toEqual([true]);
    act(() => UNSAFE_getByType('Modal' as never).props.onRequestClose());
    expect(calls()).toEqual([true, false]);
  });

  it('ekran sökülürse de bırakılır', () => {
    const { unmount } = render(<CaregiverFullScreenAlertModal />);
    emit('sos');
    unmount();
    expect(calls()).toEqual([true, false]);
  });

  it('SOS olmayan uyarı pencereye dokunmaz', () => {
    render(<CaregiverFullScreenAlertModal />);
    emit('taken');
    expect(calls()).toEqual([]);
  });

  it('"Hastayı Ara" numara gelene kadar pencereyi tutar', async () => {
    let resolvePhone: (phone: string) => void = () => {};
    (getPatientPhoneNumber as jest.Mock).mockReturnValue(
      new Promise<string>(resolve => {
        resolvePhone = resolve;
      })
    );
    const { getByText } = render(<CaregiverFullScreenAlertModal />);
    emit('sos');
    fireEvent.press(getByText('Hastayı hemen ara'));
    expect(calls()).toEqual([true]);
    await act(async () => resolvePhone('+905550000000'));
    expect(calls()).toEqual([true, false]);
  });
});
