/**
 * SettingsScreen tests — Sprint 8
 * useSettingsScreen hook mock'lu. Component render testleri.
 */

import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  StyleSheet: {
    create: <T,>(styles: T): T => styles,
    flatten: <T,>(styles: T): T => styles,
  },
  Platform: { OS: 'android' },
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  Switch: 'Switch',
  TouchableOpacity: 'TouchableOpacity',
  Pressable: 'Pressable',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  TextInput: 'TextInput',
  // Kapalı sayfa içeriğini çizmez (gerçek Modal gibi).
  Modal: ({ visible, children }: { visible?: boolean; children?: React.ReactNode }) =>
    visible ? children : null,
  Image: 'Image',
  ActivityIndicator: 'ActivityIndicator',
  ToastAndroid: { show: jest.fn() },
  Share: { share: jest.fn() },
  NativeModules: {
    WidgetDataModule: { setWidgetData: jest.fn() },
  },
  UIManager: { setLayoutAnimationEnabledExperimental: jest.fn() },
  useWindowDimensions: () => ({ width: 390, height: 844, scale: 1, fontScale: 1 }),
  // useOemShieldStatus paylasimli hook'u AppState'i dinliyor.
  AppState: {
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

// Çipler (alarm testi süresi) gerçek; yalnız animasyonlu dokunma kabı sadeleştirilir.
jest.mock('../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: ({ children, ...props }: { children?: unknown; [k: string]: unknown }) =>
      ReactLocal.createElement('TouchableOpacity', props, children),
  };
});

// useSettingsScreen hook mock
jest.mock('../../hooks/useSettingsScreen', () => ({
  useSettingsScreen: () => ({
    navigation: { navigate: jest.fn(), goBack: jest.fn() },
    colors: {
      background: '#fff',
      surface: '#f5f5f5',
      text: '#000',
      primary: '#4ECDC4',
      textSecondary: '#666',
      border: '#ddd',
      danger: '#ff0000',
      success: '#00ff00',
      warning: '#ffaa00',
      card: '#fff',
    },
    isDark: false,
    theme: 'light',
    setTheme: jest.fn(),
    language: 'tr',
    setLanguage: jest.fn(),
    settings: {
      language: 'tr',
      fullScreenAlarmEnabled: true,
      vibrationEnabled: true,
      alarmModeEnabled: false,
      quietHoursEnabled: false,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      cloudSyncEnabled: false,
      dailySummaryTime: '08:00',
      theme: 'light',
      wakeUpTime: '08:00',
      sleepTime: '23:00',
    },
    updateSettings: jest.fn(),
    isSyncing: false,
    user: { uid: 'test-uid', email: 'test@test.com' },
    isPremium: false,
    remainingDays: 30,
    pickerState: { type: null, visible: false },
    togglePicker: jest.fn(),
    closePicker: jest.fn(),
    parseTimeToDate: jest.fn(),
    handleTimeChange: jest.fn(),
    handleTestNotification: jest.fn(),
    handleTestVoice: jest.fn(),
    handleExportData: jest.fn(),
    handleImportData: jest.fn(),
    handleSyncFromCloud: jest.fn(),
    handleSyncToCloud: jest.fn(),
    handleResetAllData: jest.fn(),
    handleLogout: jest.fn(),
    formatLastSync: jest.fn(() => 'Never'),
    handleSync: jest.fn(),
  }),
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'tr',
    t: { common: {} },
  }),
}));

jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showError: jest.fn(),
    showInfo: jest.fn(),
    showSuccess: jest.fn(),
  }),
}));

jest.mock('../../hooks/useUserProfile', () => ({
  useUserProfile: () => ({
    profile: { layout: 'A', accentColor: 'mint', version: 2, updatedAt: new Date().toISOString() },
    setLayout: jest.fn(),
    setAccentColor: jest.fn(),
    isLoading: false,
  }),
}));

/**
 * v1.8.4 — Bu mock GERCEK zustand'i taklit ETMIYORDU: `useMedicineStore`
 * yalnizca `getState` tasiyan bir NESNE olarak tanimlanmisti, oysa gercek
 * store CAGRILABILIR bir fonksiyon (`useMedicineStore(selector)`) ve
 * uzerinde `getState` de var. Ekran selector'lu kullanima gecince mock
 * "is not a function" ile patladi — yani sahte, gercegin sunmadigi bir
 * sozlesmeyi dogruluyordu. Artik iki kullanim da desteklenmis durumda.
 */
jest.mock('../../stores/medicineStore', () => {
  const state = {
    medicines: [],
    reminderTimes: [],
    medicineLogs: [],
    settings: {},
    clearAllData: jest.fn().mockResolvedValue(undefined),
  };
  const useMedicineStore = (selector?: (s: typeof state) => unknown) =>
    typeof selector === 'function' ? selector(state) : state;
  useMedicineStore.getState = () => state;
  useMedicineStore.setState = () => undefined;

  return { useMedicineStore };
});

// Mock the settings components to simple text
jest.mock('../../components/settings', () => {
  const simpleMock = () => null;
  return {
    ProfileHeaderCard: simpleMock,
    SettingsSection: ({ children }: any) => children || null,
    SettingRow: simpleMock,
    OptionPicker: simpleMock,
    PremiumCard: simpleMock,
    DailyScheduleSection: (props: any) => {
      const React = require('react');
      const { View } = require('react-native');
      return React.createElement(View, { testID: 'mock-daily-schedule-section', ...props });
    },
    CaregiverSection: simpleMock, // Sprint 90
    AppearanceSection: simpleMock,
    AccentColorRow: simpleMock,
    // NotificationSection KALDIRILDI (v1.7.1): tam ekran alarm anahtarini
    // onay diyalogu OLMADAN degistiren olu bir ikinci bilesendi.
    DevTestSection: simpleMock,
    AdditionalFeaturesSection: simpleMock,
    BackupRestoreSection: simpleMock,
    AccountSection: simpleMock,
    AboutSection: simpleMock,
  };
});

// DataSecuritySection (hesap silme satırı) tema error token'ını useTheme'den okur.
jest.mock('../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../helpers/themeMock');
  return {
    ...(jest.requireActual('../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(),
  };
});

jest.mock('../../contexts/AccentContext', () => ({
  useAccent: () => ({
    palette: {
      id: 'mint',
      lightPrimary: '#14B8A6',
      darkPrimary: '#2DD4BF',
      preview: '#14B8A6',
    },
  }),
}));

jest.mock('../../hooks/useLowStockDismiss', () => ({
  useLowStockDismiss: () => ({
    isLoading: false,
    isDismissed: false,
    dismissedAt: null,
    checkDismissed: () => false,
    dismiss: jest.fn(),
    reset: jest.fn(),
  }),
}));

import SettingsScreen from '../../screens/SettingsScreen';

describe('SettingsScreen', () => {
  it('renders without crashing', () => {
    const { root } = render(<SettingsScreen />);
    expect(root).toBeTruthy();
  });

  it('renders ScrollView', () => {
    const { UNSAFE_root } = render(<SettingsScreen />);
    expect(UNSAFE_root).toBeTruthy();
  });

  it('Günlük düzen bölümü uyanma/uyku ve Gece Modu ayarlarını tek bölümde alır', () => {
    const { getByTestId } = render(<SettingsScreen />);
    const section = getByTestId('mock-daily-schedule-section');
    expect(section.props.settings.wakeUpTime).toBe('08:00');
    expect(section.props.settings.quietHoursStart).toBe('22:00');
    expect(typeof section.props.onQuietStartPress).toBe('function');
    expect(typeof section.props.onSettingChange).toBe('function');
  });

  it('kök sekmedir: başlık "Ayarlar", geri düğmesi ve slogan yok', () => {
    const { getByText, queryByText, queryByLabelText } = render(<SettingsScreen />);
    expect(getByText('Ayarlar')).toBeTruthy();
    expect(queryByText(/Uygulama Tercihleri/)).toBeNull();
    expect(queryByLabelText('Geri')).toBeNull();
  });
});
