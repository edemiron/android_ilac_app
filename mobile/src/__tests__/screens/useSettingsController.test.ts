import { renderHook, act } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { useSettingsController } from '../../screens/SettingsScreen/hooks/useSettingsController';
import { useMedicineStore } from '../../stores/medicineStore';
import * as backupRestoreService from '../../services/backupRestoreService';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

const mockShowAlert = jest.fn();
const mockShowError = jest.fn();
const mockShowInfo = jest.fn();

jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showAlert: mockShowAlert,
    showError: mockShowError,
    showInfo: mockShowInfo,
  }),
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'tr',
    t: (key: string) => key,
  }),
}));

jest.mock('expo-clipboard', () => ({
  getStringAsync: jest.fn(),
}));

jest.mock('../../hooks/useSettingsScreen', () => ({
  useSettingsScreen: () => ({
    settings: {
      wakeUpTime: '08:00',
      sleepTime: '23:00',
      alarmSound: 'radar',
      alarmVolume: 80,
    },
    updateSettings: jest.fn(),
    pickerState: {},
    togglePicker: jest.fn(),
    closePicker: jest.fn(),
    handleTimeChange: jest.fn(),
    parseTimeToDate: jest.fn(),
    formatTimeDisplay: jest.fn(),
    navigation: { navigate: jest.fn() },
    user: null,
    isPremium: false,
    remainingDays: 0,
    logout: jest.fn(),
  }),
}));

const mockRestoreFromBackup = jest.fn();

jest.mock('../../stores/medicineStore', () => {
  const state = {
    medicines: [],
    reminderTimes: [],
    medicineLogs: [],
    settings: { ttsEnabled: true },
    // Geri yukleme ham setState ile DEGIL, dogrulanmis store eylemiyle yapilir.
    restoreFromBackup: (...args: unknown[]) => mockRestoreFromBackup(...args),
  };
  return {
    useMedicineStore: {
      getState: () => state,
      setState: jest.fn(),
    },
  };
});

describe('useSettingsController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRestoreFromBackup.mockResolvedValue(true);
  });

  it('handleImportBackup guides user when clipboard is empty or does not start with {', async () => {
    (Clipboard.getStringAsync as jest.Mock).mockResolvedValueOnce('');

    const { result } = renderHook(() => useSettingsController());

    await act(async () => {
      await result.current.handleImportBackup();
    });

    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'info',
        title: 'Yedekten Geri Yükle',
        message: expect.stringContaining('panoya kopyalayın'),
      })
    );
  });

  it('handleImportBackup shows error when json fails validation', async () => {
    (Clipboard.getStringAsync as jest.Mock).mockResolvedValueOnce('{"corrupted": true}');
    jest.spyOn(backupRestoreService, 'parseAndValidateBackupJson').mockReturnValueOnce({
      isValid: false,
      error: 'İlaç listesi dizi olmalıdır.',
    });

    const { result } = renderHook(() => useSettingsController());

    await act(async () => {
      await result.current.handleImportBackup();
    });

    expect(mockShowError).toHaveBeenCalledWith(
      'Geçersiz Yedek Paketi',
      'İlaç listesi dizi olmalıdır.'
    );
  });

  it('handleImportBackup asks confirmation and restores data atomically', async () => {
    const validData: any = {
      medicines: [{ id: 'm1', name: 'Aspirin' }],
      reminderTimes: [{ id: 'r1', medicineId: 'm1', time: '09:00' }],
      medicineLogs: [{ id: 'l1', medicineId: 'm1' }],
      settings: { snoozeDuration: 10 },
    };

    (Clipboard.getStringAsync as jest.Mock).mockResolvedValueOnce(JSON.stringify(validData));
    jest.spyOn(backupRestoreService, 'parseAndValidateBackupJson').mockReturnValueOnce({
      isValid: true,
      payload: validData,
      summary: {
        medicineCount: 1,
        reminderCount: 1,
        logCount: 1,
      },
    });

    const { result } = renderHook(() => useSettingsController());

    await act(async () => {
      await result.current.handleImportBackup();
    });

    // Alert should be displayed with confirmation button
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'warning',
        title: 'Yedek Geri Yüklensin mi?',
        buttons: expect.any(Array),
      })
    );

    // Trigger the confirm button handler
    const alertCall = mockShowAlert.mock.calls[0][0];
    const confirmButton = alertCall.buttons.find((b: any) => b.style === 'destructive');
    expect(confirmButton).toBeDefined();

    await act(async () => {
      await confirmButton.onPress();
    });

    // Ham setState YOK; dogrulama + alarm yeniden planlamasi store eyleminde.
    expect(useMedicineStore.setState).not.toHaveBeenCalled();
    expect(mockRestoreFromBackup).toHaveBeenCalledTimes(1);
    expect(mockRestoreFromBackup).toHaveBeenCalledWith(
      expect.objectContaining({
        medicines: validData.medicines,
        reminderTimes: validData.reminderTimes,
        medicineLogs: validData.medicineLogs,
        // Mevcut ayarlarin uzerine birlesir, settingsUpdatedAt damgalanir.
        settings: expect.objectContaining({
          ttsEnabled: true,
          snoozeDuration: 10,
          settingsUpdatedAt: expect.any(String),
        }),
      })
    );

    // Verify success dialog shown
    expect(mockShowInfo).toHaveBeenCalledWith('Başarılı', 'Yedek başarıyla geri yüklendi.');
  });

  it('geri yukleme dogrulanamazsa basari DEGIL hata gosterilir', async () => {
    const validData: any = {
      medicines: [{ id: 'm1', name: 'Aspirin' }],
      reminderTimes: [],
      medicineLogs: [],
      settings: {},
    };
    (Clipboard.getStringAsync as jest.Mock).mockResolvedValueOnce(JSON.stringify(validData));
    jest.spyOn(backupRestoreService, 'parseAndValidateBackupJson').mockReturnValueOnce({
      isValid: true,
      payload: validData,
      summary: { medicineCount: 1, reminderCount: 0, logCount: 0 },
    });
    mockRestoreFromBackup.mockResolvedValueOnce(false);

    const { result } = renderHook(() => useSettingsController());
    await act(async () => {
      await result.current.handleImportBackup();
    });
    const confirmButton = mockShowAlert.mock.calls[0][0].buttons.find(
      (b: any) => b.style === 'destructive'
    );
    await act(async () => {
      await confirmButton.onPress();
    });

    expect(mockShowInfo).not.toHaveBeenCalled();
    expect(mockShowError).toHaveBeenCalledWith('Geri Yükleme Hatası', expect.any(String));
  });
});
