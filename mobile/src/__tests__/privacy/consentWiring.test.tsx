/* global __dirname */
/**
 * Rızanın uygulamaya bağlandığı yerler: "şimdi eşitle", çıkış ve alarm.
 */
import * as fs from 'fs';
import * as path from 'path';
import { act, renderHook } from '@testing-library/react-native';

const mockAlert = {
  showAlert: jest.fn(),
  showConfirm: jest.fn(),
  showError: jest.fn(),
  showInfo: jest.fn(),
  showSuccess: jest.fn(),
};
jest.mock('../../contexts/AlertContext', () => ({ useAlert: () => mockAlert }));
const mockUser = { uid: 'test-user' };
const mockLogout = jest.fn().mockResolvedValue(undefined);
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, logout: mockLogout }),
}));
jest.mock('../../contexts/SubscriptionContext', () => ({ useSubscription: () => ({}) }));
jest.mock('../../contexts/ThemeContext', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => key, setLanguage: jest.fn() }),
}));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({}) }));
jest.mock('../../utils/notifications', () => ({}));
jest.mock('../../utils/notifications/testAlarm', () => ({}));
jest.mock('../../utils/notifications/channels', () => ({ ALARM_CHANNEL_ID: 'a' }));
jest.mock('../../services/drugInteraction', () => ({}));
jest.mock('../../utils/speech', () => ({ speak: jest.fn() }));
const mockStore = {
  settings: {},
  medicines: [],
  syncToCloud: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../../stores/medicineStore', () => ({ useMedicineStore: () => mockStore }));

import { useSettingsScreen } from '../../hooks/useSettingsScreen';
import { useConsentPromptStore } from '../../services/consentPrompt';
import { setActiveConsentUser } from '../../stores/consentStore';
import { answerPromptWith, grantConsent, revokeConsent } from '../helpers/consent';

beforeEach(() => {
  jest.clearAllMocks();
  mockUser.uid = 'test-user';
});

describe('Ayarlar → Bulutla şimdi eşitle', () => {
  it('rıza verilmezse "yedeklendi" DENMEZ', async () => {
    revokeConsent('cloudSync');
    const { result } = renderHook(() => useSettingsScreen());
    await act(async () => {
      const sync = result.current.handleSync();
      await answerPromptWith(false);
      await sync;
    });
    expect(mockStore.syncToCloud).not.toHaveBeenCalled();
    expect(mockAlert.showSuccess).not.toHaveBeenCalled();
  });

  it('rıza varken sormadan eşitler', async () => {
    grantConsent('cloudSync');
    const { result } = renderHook(() => useSettingsScreen());
    await act(() => result.current.handleSync());
    expect(useConsentPromptStore.getState().kind).toBeNull();
    expect(mockStore.syncToCloud).toHaveBeenCalledTimes(1);
    expect(mockAlert.showSuccess).toHaveBeenCalledTimes(1);
  });

  it('misafire giriş yapması söylenir', async () => {
    mockUser.uid = 'guest_local_user';
    setActiveConsentUser('guest_local_user');
    const { result } = renderHook(() => useSettingsScreen());
    await act(() => result.current.handleSync());
    expect(mockStore.syncToCloud).not.toHaveBeenCalled();
    expect(mockAlert.showInfo.mock.calls[0][1]).toContain('giriş yapın');
  });
});

describe('çıkış onayı', () => {
  it.each([
    ['kapalıyken verinin silineceğini söyler', false],
    ['açıkken eski metni gösterir', true],
  ])('eşitleme %s', (_ad, granted) => {
    if (granted) grantConsent('cloudSync');
    else revokeConsent('cloudSync');
    const { result } = renderHook(() => useSettingsScreen());
    act(() => result.current.handleLogout());
    const message = mockAlert.showConfirm.mock.calls[0][1] as string;
    expect(message.includes('KALICI olarak silinir')).toBe(!granted);
    expect(mockLogout).not.toHaveBeenCalled();
  });
});

describe('App.tsx bağlantısı', () => {
  const app = fs.readFileSync(path.resolve(__dirname, '../../../App.tsx'), 'utf8');

  it('alarm ekranına geçmeden önce açık rıza penceresi kapatılır', () => {
    const body = app.slice(app.indexOf('navigateToAlarmScreen: (data'));
    const close = body.indexOf('closeConsentPrompt(false)');
    expect(close).toBeGreaterThan(-1);
    expect(close).toBeLessThan(body.indexOf("navigate('Alarm'"));
  });

  it('eşitleme sorusu ana sekme ekranının içindedir (Modal değil), pencere kökte durur', () => {
    expect(app).toMatch(/<Stack\.Screen name="Main" component=\{MainScreen\}/);
    expect(app).toMatch(/<CloudConsentGate>\s*<MainTabs \/>/);
    expect(app).toContain('<ConsentPromptHost />');
    const gate = fs.readFileSync(
      path.resolve(__dirname, '../../components/privacy/CloudConsentGate.tsx'),
      'utf8'
    );
    expect(gate).not.toMatch(/<Modal/);
  });
});
