/**
 * Kilit açılınca geri gelen uyarı, üstünde açıldığı pencerenin arkasında kalmaz.
 *
 * Emülatör: pencere ile uyarı aynı anda geri gelince Android uyarıyı alta koyuyordu; "Kritik ilaç
 * etkileşimi" gibi yanıt bekleyen bir kutu görünmüyor, penceredeki "Kaydet" tepkisiz kalıyordu.
 */
import { useLayoutEffect } from 'react';

const mockOpenWindows: string[] = [];
jest.mock('react-native', () => {
  const { useLayoutEffect: useMockLayoutEffect } = require('react');
  return {
    __esModule: true,
    View: 'View',
    Text: 'Text',
    ScrollView: 'ScrollView',
    TouchableOpacity: 'TouchableOpacity',
    StyleSheet: {
      create: <T,>(s: T): T => s,
      flatten: (style: unknown) => Object.assign({}, ...[style].flat(3).filter(Boolean)),
      absoluteFillObject: {},
      hairlineWidth: 1,
    },
    Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
    // Android'deki gibi: pencereler gösterildikleri sırayla üst üste dizilir.
    Modal: ({ visible = true, testID = 'uyarı', children }: any) => {
      useMockLayoutEffect(() => {
        if (!visible) return undefined;
        mockOpenWindows.push(testID);
        return () => void mockOpenWindows.splice(mockOpenWindows.indexOf(testID), 1);
      }, [visible, testID]);
      return visible ? children : null;
    },
  };
});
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

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AppModal } from '../../components/common/AppModal';
import { AlertProvider, useAlert } from '../../contexts/AlertContext';
import { clearAppLockState, setAppLockState, useAppLockStore } from '../../stores/appLockStore';

let warn: (title: string) => void = () => undefined;
function FormWindow() {
  const { showWarning } = useAlert();
  warn = showWarning;
  return (
    <AppModal testID="form">
      <Text onPress={() => showWarning('Kritik etkileşim')}>Kaydet</Text>
    </AppModal>
  );
}

let windowsAtUnlock: string[] | null = null;
/** Pencerelerin geri geldiği çizimde hangilerinin açık olduğunu yazar; en son çizildiği için. */
function UnlockProbe() {
  const isLocked = useAppLockStore(state => state.isLocked);
  useLayoutEffect(() => {
    if (!isLocked) windowsAtUnlock = [...mockOpenWindows];
  }, [isLocked]);
  return null;
}

const lock = () => act(() => setAppLockState({ isLocked: true, isCovering: true }));
const unlock = () => act(() => clearAppLockState());

beforeEach(() => {
  mockOpenWindows.length = 0;
  windowsAtUnlock = null;
  clearAppLockState();
  render(
    <>
      <AlertProvider>
        <FormWindow />
      </AlertProvider>
      <UnlockProbe />
    </>
  );
});

it('uyarı pencerelerden sonra gösterilir, üstlerinde kalır', () => {
  fireEvent.press(screen.getByText('Kaydet'));
  expect(mockOpenWindows).toEqual(['form', 'uyarı']);

  lock();
  expect(mockOpenWindows).toEqual([]);

  unlock();
  expect(windowsAtUnlock).toEqual(['form']);
  expect(mockOpenWindows).toEqual(['form', 'uyarı']);
});

it('kilitliyken istenen uyarı kilit açılınca gösterilir', () => {
  lock();
  act(() => warn('Kaydedilemedi'));
  expect(mockOpenWindows).toEqual([]);

  unlock();
  expect(mockOpenWindows).toEqual(['form', 'uyarı']);
});
