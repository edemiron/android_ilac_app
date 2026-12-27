import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
    hairlineWidth: 1,
  },
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  Switch: 'Switch',
  Platform: { OS: 'android' },
  NativeModules: {},
  useWindowDimensions: () => ({ width: 390, height: 844, scale: 1, fontScale: 1 }),
  AppState: {
    addEventListener: () => ({ remove: () => undefined }),
  },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Çip gerçek bileşen; yalnız animasyonlu dokunma kabı sadeleştirilir.
jest.mock('../../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: ({ children, ...props }: { children?: unknown; [k: string]: unknown }) =>
      ReactLocal.createElement('TouchableOpacity', props, children),
  };
});

// Kart, satırı bölümlerle aynı yerden (settings index) alır; gerçek SettingRow denenir.
jest.mock('../../../components/settings', () => ({
  SettingRow: jest.requireActual('../../../components/settings/SettingRow').SettingRow,
}));

jest.mock('../../../hooks/useHaptics', () => ({
  useHaptics: () => ({ light: jest.fn() }),
}));

jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));

const mockColors = {
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  primary: '#0D9488',
  border: '#E2E8F0',
};

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: mockColors,
    isDark: false,
  }),
}));

const mockShowInfo = jest.fn();
const mockShowError = jest.fn();

jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showInfo: mockShowInfo,
    showError: mockShowError,
  }),
}));

// İzin durumu artık paylaşımlı useOemShieldStatus hook'undan okunuyor.
// Rozetler bu mock'un döndürdüğü gerçek değerlere bağlı.
const mockShieldStatus = {
  oem: 'generic' as const,
  manufacturer: 'generic',
  brand: 'generic',
  model: 'Test Device',
  sdkVersion: 34,
  notifications: true,
  exactAlarm: true,
  batteryOptimizationIgnored: true,
  fullScreenIntent: true,
  hasCustomOEMShield: false,
};

let mockShieldState: {
  phase: 'unknown' | 'loading' | 'resolved';
  status: typeof mockShieldStatus | null;
} = { phase: 'resolved', status: mockShieldStatus };

const mockShieldRefresh = jest.fn().mockResolvedValue(undefined);
const mockNotifySettingsOpened = jest.fn();

const mockOpenNotificationSettings = jest.fn().mockResolvedValue(undefined);
jest.mock('../../../utils/notifications/permissions', () => ({
  openNotificationSettings: () => mockOpenNotificationSettings(),
}));

jest.mock('../../../hooks/useOemShieldStatus', () => ({
  useOemShieldStatus: () => ({
    phase: mockShieldState.phase,
    status: mockShieldState.status,
    isRefreshing: false,
    lastCheckedAt: mockShieldState.phase === 'resolved' ? 1 : null,
    hasError: false,
    isResolved: mockShieldState.phase === 'resolved' && mockShieldState.status !== null,
    refresh: mockShieldRefresh,
    notifySettingsOpened: mockNotifySettingsOpened,
  }),
}));

const mockMeds = [
  {
    id: 'med-parol',
    name: 'PAROL PLUS',
    dosage: '1 tablet',
    instructions: 'after_meal',
    color: '#3B82F6',
    isActive: true,
    frequency: 'daily' as const,
    durationDays: 14,
    times: ['09:00'],
    createdAt: '2026-08-31T10:00:00Z',
    updatedAt: '2026-08-31T10:00:00Z',
  },
];

const mockTimes = [
  {
    id: 'rt-1',
    medicineId: 'med-parol',
    time: '23:59',
    isEnabled: true,
  },
];

jest.mock('../../../stores/medicineStore', () => ({
  useMedicineStore: () => ({
    medicines: mockMeds,
    reminderTimes: mockTimes,
  }),
}));

// Test alarmi tek kaynaktan (utils/notifications/testAlarm) yonetiliyor;
// component yalnizca useLockScreenAlarmTest hook'unu kullanir.
jest.mock('../../../utils/notifications/testAlarm', () => ({
  TEST_ALARM_DURATIONS: [5, 10, 30],
}));

const mockRunTest = jest.fn();
const mockCancelTest = jest.fn();

let mockTestState: {
  isRunning: boolean;
  isArmed: boolean;
  seconds: number | null;
  firesAt: string | null;
  lastResult: null | {
    ok: boolean;
    reason?: string;
    steps: Array<{ id: string; status: string; title: string; detail?: string }>;
  };
} = { isRunning: false, isArmed: false, seconds: null, firesAt: null, lastResult: null };

jest.mock('../../../hooks/useLockScreenAlarmTest', () => ({
  useLockScreenAlarmTest: () => ({
    ...mockTestState,
    isBusy: mockTestState.isRunning || mockTestState.isArmed,
    run: (seconds: number) => mockRunTest(seconds),
    cancel: mockCancelTest,
  }),
}));

import { AlarmDiagnosticCard } from '../../../screens/SettingsScreen/components/AlarmDiagnosticCard';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { Medicine, ReminderTime } from '../../../types';

describe('AlarmDiagnosticCard — Live Diagnostic Self-Check', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockShieldState = { phase: 'resolved', status: mockShieldStatus };
    mockTestState = {
      isRunning: false,
      isArmed: false,
      seconds: null,
      firesAt: null,
      lastResult: null,
    };
    mockRunTest.mockResolvedValue({ ok: true, steps: [] });
  });

  const testColors = mockColors as unknown as ThemeColors;
  // NOT: rollingHorizonScheduler.ts, gerçek `Medicine` tipinde olmayan
  // durationDays/times/frequency:string alanlarını okuyor. Mock o şekle uyuyor.
  const testMeds = mockMeds as unknown as Medicine[];
  const testTimes = mockTimes as unknown as ReminderTime[];

  it('renders diagnostic headers, badges and 14-day projection summary', () => {
    const { getByText, getAllByText, queryByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    // Başlık sonucu söyler; izinler ad + durum satırıdır.
    expect(getByText('Alarm izinleri tamam')).toBeTruthy();
    expect(getByText('Tam zamanında alarm izni')).toBeTruthy();
    expect(getAllByText('Açık').length).toBe(2);
    expect(queryByText(/USE_EXACT_ALARM/)).toBeNull();
    expect(getByText('14 günde planlanan doz')).toBeTruthy();
    expect(getByText('5 saniye sonra test alarmı çal')).toBeTruthy();
  });

  it('bildirim izni kapalıyken "tamam" demez, izni açtıran satırı gösterir', async () => {
    mockShieldState = {
      phase: 'resolved',
      status: { ...mockShieldStatus, notifications: false },
    };
    const { getByText, queryByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    expect(queryByText('Alarm izinleri tamam')).toBeNull();
    expect(getByText('Alarmda düzeltilecek şey var')).toBeTruthy();
    fireEvent.press(getByText('Bildirim izni'));
    await waitFor(() => expect(mockOpenNotificationSettings).toHaveBeenCalled());
    expect(mockNotifySettingsOpened).toHaveBeenCalled();
  });

  it('triggers the test through the single-source engine with the default delay', async () => {
    const { getByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    fireEvent.press(getByText('5 saniye sonra test alarmı çal'));

    await waitFor(() => {
      expect(mockRunTest).toHaveBeenCalledWith(5);
      expect(mockShowInfo).toHaveBeenCalledWith(
        'Test alarmı kuruldu',
        expect.stringContaining('5 saniye sonra çalacak')
      );
    });
  });

  it('runs the test with the delay chosen in the duration picker', async () => {
    const { getByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    fireEvent.press(getByText('30 sn'));
    fireEvent.press(getByText('30 saniye sonra test alarmı çal'));

    await waitFor(() => {
      expect(mockRunTest).toHaveBeenCalledWith(30);
    });
  });

  it('surfaces a concrete reason instead of failing silently', async () => {
    mockRunTest.mockResolvedValue({
      ok: false,
      reason: 'notifications-denied',
      steps: [{ id: 'notifications', status: 'fail', title: 'Bildirim izni' }],
    });

    const { getByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    fireEvent.press(getByText('5 saniye sonra test alarmı çal'));

    await waitFor(() => {
      expect(mockShowError).toHaveBeenCalledWith(
        'Test başlatılamadı',
        expect.stringContaining('Bildirim izni kapalı')
      );
      expect(mockShowInfo).not.toHaveBeenCalled();
    });
  });

  it('renders the step-by-step result output', () => {
    mockTestState = {
      isRunning: false,
      isArmed: false,
      seconds: null,
      firesAt: null,
      lastResult: {
        ok: true,
        steps: [
          { id: 'notifications', status: 'ok', title: 'Bildirim izni' },
          {
            id: 'full-screen-intent',
            status: 'warn',
            title: 'Tam ekran bildirim izni',
            detail: 'Kapalı — alarm kilit ekranını açamaz.',
          },
        ],
      },
    };

    const { getByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    expect(getByText('Bildirim izni')).toBeTruthy();
    expect(getByText('Tam ekran bildirim izni')).toBeTruthy();
    expect(getByText('Kapalı — alarm kilit ekranını açamaz.')).toBeTruthy();
  });

  it('shows a neutral checking state and no permission warning before status resolves', () => {
    mockShieldState = { phase: 'loading', status: null };

    const { getByText, getAllByText, queryByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    // Nötr "kontrol ediliyor" metni
    expect(getByText('Alarm durumu kontrol ediliyor…')).toBeTruthy();
    expect(getAllByText('Kontrol ediliyor…').length).toBe(2);

    // Veri hazır olmadan "izin yok" uyarısı FLASH ETMEMELİ
    expect(queryByText('Kilit ekranında gösterme izni')).toBeNull();
    expect(queryByText(/^Kapalı\./)).toBeNull();
  });

  it('reflects a revoked full-screen-intent permission from the shared hook', () => {
    mockShieldState = {
      phase: 'resolved',
      status: { ...mockShieldStatus, fullScreenIntent: false, exactAlarm: false },
    };

    const { getByText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );

    expect(getByText('Alarmda düzeltilecek şey var')).toBeTruthy();
    expect(getByText(/^Kapalı\. Alarm tam saatinde çalmayabilir/)).toBeTruthy();
    expect(getByText('Kilit ekranında gösterme izni')).toBeTruthy();
  });

  it('kilit ekrani satiri emojisiz, button rolu ve ipucuyla okunur; EN metin sadelesir', () => {
    mockShieldState = {
      phase: 'resolved',
      status: { ...mockShieldStatus, fullScreenIntent: false, exactAlarm: true },
    };

    const tr = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );
    const lockRow = tr.getByLabelText('Kilit ekranında gösterme izni');
    expect(lockRow.props.accessibilityRole).toBe('button');
    expect(lockRow.props.accessibilityHint).toBe('Kapalı. Sistem ayarlarını açmak için dokunun.');
    expect(tr.queryByText(/🔒|\(Dokunun\)/)).toBeNull();
    expect(tr.queryByText(/🧪/)).toBeNull();
    tr.unmount();

    const en = render(
      <AlarmDiagnosticCard
        language="en"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );
    expect(en.getByText('Show on lock screen permission')).toBeTruthy();
    expect(en.getByText('Exact alarm permission')).toBeTruthy();
  });

  it('Yenile dugmesi 48x48 dokunma kabi ve button rolu tasir, hitSlop kullanmaz', () => {
    const { getByLabelText } = render(
      <AlarmDiagnosticCard
        language="tr"
        colors={testColors}
        medicines={testMeds}
        reminderTimes={testTimes}
      />
    );
    const refresh = getByLabelText('Yenile');
    expect(refresh.props.accessibilityRole).toBe('button');
    expect(refresh.props.hitSlop).toBeUndefined();
    const style = Object.assign({}, ...[refresh.props.style].flat(Infinity).filter(Boolean));
    expect(style.width).toBe(48);
    expect(style.height).toBe(48);
  });
});
