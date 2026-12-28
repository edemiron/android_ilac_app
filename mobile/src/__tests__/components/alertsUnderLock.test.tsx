/**
 * Uygulama kilidi ve uyarı kutuları.
 *
 * React Native'in `Alert.alert` kutusu uygulamanın çizmediği ayrı bir penceredir; kilitlenince PIN
 * ekranının üstünde kalıyor, içindeki düğmeler (ilaçları kaydet, 112'yi ara, sireni sustur) PIN
 * girmeden çalışıyordu. Uyarılar artık kilide uyan pencerede açılır.
 *
 * Pencereler, uyarı sağlayıcısı ve kilit durumu gerçek; React Native bileşenleri ve servisler taklit.
 */
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

jest.mock('react-native', () => {
  const ReactLocal = require('react');
  return {
    __esModule: true,
    View: 'View',
    Text: 'Text',
    TextInput: 'TextInput',
    ScrollView: 'ScrollView',
    Pressable: 'Pressable',
    TouchableOpacity: 'TouchableOpacity',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    ActivityIndicator: 'ActivityIndicator',
    Switch: 'Switch',
    // Android'deki gibi: görünmeyen pencerenin içi hiç kurulmaz.
    Modal: ({ visible = true, children, ...props }: any) =>
      visible ? ReactLocal.createElement('Modal', props, children) : null,
    StyleSheet: {
      create: <T,>(s: T): T => s,
      flatten: <T,>(s: T): T => s,
      hairlineWidth: 1,
      absoluteFillObject: {},
    },
    AccessibilityInfo: { setAccessibilityFocus: jest.fn() },
    findNodeHandle: () => 1,
    Alert: { alert: jest.fn() },
    Keyboard: { addListener: () => ({ remove: () => undefined }), dismiss: jest.fn() },
    Linking: { canOpenURL: jest.fn(), openURL: jest.fn() },
    Vibration: { vibrate: jest.fn(), cancel: jest.fn() },
    Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
  };
});
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-clipboard', () => ({ getStringAsync: jest.fn() }));
jest.mock('../../components/common/MotiPressable', () => ({ MotiPressable: 'MotiPressable' }));
jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  const theme = { colors: actual.lightColors, isDark: false };
  return { ...actual, useTheme: () => theme, useThemeSafe: () => theme };
});
jest.mock('../../contexts/LanguageContext', () => {
  const language = { language: 'tr', t: (key: string) => (key === 'ok' ? 'Tamam' : key) };
  return { useLanguage: () => language, useLanguageSafe: () => language };
});
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));
jest.mock('../../services/caregiverService', () => ({ sendEmergencySosToCaregivers: jest.fn() }));
jest.mock('../../utils/alarmSoundManager', () => ({
  playAlarmSound: jest.fn().mockResolvedValue(undefined),
  stopAlarmSound: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../services/aiMedicineService', () => ({ analyzeBatchMedicineImage: jest.fn() }));
jest.mock('../../services/consentPrompt', () => ({ requestConsent: jest.fn() }));
jest.mock('../../utils/imageCapture', () => ({}));
jest.mock('../../services/drugInteraction', () => ({
  ...jest.requireActual('../../services/drugInteraction'),
  checkDrugInteractions: jest.fn(),
  checkInteractionLocal: jest.fn(),
}));
jest.mock('../../utils/notifications', () => ({ scheduleMedicineNotification: jest.fn() }));
jest.mock('../../utils/notifications/schedule', () => ({
  scheduleMedicineNotification: jest.fn(),
}));

const mockAddMedicine = jest.fn((_medicine: { name: string }) => 'yeni-ilac');
jest.mock('../../stores/medicineStore', () => {
  const store = {
    medicines: [],
    settings: {},
    addMedicine: (medicine: { name: string }) => mockAddMedicine(medicine),
    getReminderTimesForMedicine: () => [],
    getMedicineById: () => null,
  };
  return { useMedicineStore: Object.assign(() => store, { getState: () => store }) };
});

import { EReceteImportModal } from '../../components/addMedicine/EReceteImportModal';
import { BatchMedicineImportModal } from '../../components/common/BatchMedicineImportModal';
import { EmergencySosModal } from '../../components/common/EmergencySosModal';
import { AlertProvider } from '../../contexts/AlertContext';
import { lightColors } from '../../contexts/ThemeContext';
import { sendEmergencySosToCaregivers } from '../../services/caregiverService';
import { checkDrugInteractions, checkInteractionLocal } from '../../services/drugInteraction';
import { clearAppLockState, setAppLockState } from '../../stores/appLockStore';
import { stopAlarmSound } from '../../utils/alarmSoundManager';

const INTERACTION = {
  id: 'etkilesim',
  drug1: 'MAJEZIK',
  drug2: 'PAROL',
  severity: 'high',
  description: 'Kanama riski.',
};

const lock = () => act(() => setAppLockState({ isLocked: true, isCovering: true }));
const unlock = () => act(() => clearAppLockState());
/** Uyarı uygulama penceresinin üstünde ayrı pencere: en son açılan `Modal`. */
const pressBack = () => {
  const windows = screen.UNSAFE_getAllByType('Modal' as any);
  windows[windows.length - 1].props.onRequestClose();
};

const onClose = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  clearAppLockState();
  (Linking.canOpenURL as jest.Mock).mockResolvedValue(true);
  (Linking.openURL as jest.Mock).mockResolvedValue(true);
  (checkInteractionLocal as jest.Mock).mockReturnValue(INTERACTION);
  (checkDrugInteractions as jest.Mock).mockResolvedValue({ interactions: [INTERACTION] });
});

describe('SOS uyarıları', () => {
  function openSos() {
    render(
      <AlertProvider>
        <EmergencySosModal
          visible
          onClose={onClose}
          userId="hasta"
          colors={lightColors}
          language="tr"
        />
      </AlertProvider>
    );
  }

  it('ulaşmayan SOS uyarısı kilitliyken görünmez; kilit açılınca 112 düğmesiyle geri gelir', async () => {
    (sendEmergencySosToCaregivers as jest.Mock).mockResolvedValue({ reason: 'unconfirmed' });
    openSos();
    fireEvent.press(screen.getByText('Yakınlarıma acil bildirim gönder'));
    await screen.findByText('SOS Ulaşmamış Olabilir');

    lock();
    expect(screen.queryByText("112'yi Ara")).toBeNull();

    unlock();
    fireEvent.press(screen.getByText("112'yi Ara"));
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith('tel:112'));
  });

  it('siren kutusu kilitliyken görünmez; geri tuşu onu siren çalarken kapatmaz', () => {
    openSos();
    fireEvent.press(screen.getByText('Sesli siren çal'));
    expect(screen.getByText('Sireni Sustur')).toBeTruthy();

    lock();
    expect(screen.queryByText('Sireni Sustur')).toBeNull();
    unlock();

    act(() => pressBack());
    expect(stopAlarmSound).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText('Sireni Sustur'));
    expect(stopAlarmSound).toHaveBeenCalled();
    expect(screen.queryByText('Sireni Sustur')).toBeNull();
  });
});

describe('ilaç kaydeden uyarılar', () => {
  async function openEReceteConfirm() {
    render(
      <AlertProvider>
        <EReceteImportModal
          visible
          onClose={onClose}
          onSelectMedicine={jest.fn()}
          colors={lightColors}
          language="tr"
        />
      </AlertProvider>
    );
    fireEvent.changeText(
      screen.getByPlaceholderText(/Sn. Hasta, 9AB87C/i),
      'NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET MAJEZIK (1x2), 1 ADET PAROL (3x1) - ACIL SIFALAR'
    );
    fireEvent.press(screen.getByText('Reçeteyi çözümle'));
    fireEvent.press(await screen.findByText(/Reçetedeki tüm ilaçları toplu ekle/));
    await screen.findByText('Onayla ve Tümünü Ekle');
  }

  it('e-Reçete onayı kilitliyken görünmez; onaylanınca kaydeder ve sonucu gösterir', async () => {
    await openEReceteConfirm();

    lock();
    expect(screen.queryByText('Onayla ve Tümünü Ekle')).toBeNull();
    unlock();
    expect(mockAddMedicine).not.toHaveBeenCalled();

    await act(async () => fireEvent.press(screen.getByText('Onayla ve Tümünü Ekle')));
    expect(mockAddMedicine).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/2 ilaç başarıyla eklendi/)).toBeTruthy();
  });

  it('"kaydedildi" kutusu geri tuşuyla kapanmaz: liste ikinci kez kaydedilemez', async () => {
    await openEReceteConfirm();
    await act(async () => fireEvent.press(screen.getByText('Onayla ve Tümünü Ekle')));

    act(() => pressBack());
    expect(screen.getByText(/2 ilaç başarıyla eklendi/)).toBeTruthy();

    fireEvent.press(screen.getByText('Tamam'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('toplu eklemede kritik etkileşim: vazgeçince kutu kapanır, ilaç kaydedilmez', async () => {
    render(
      <AlertProvider>
        <BatchMedicineImportModal visible onClose={onClose} />
      </AlertProvider>
    );
    fireEvent.press(screen.getByText('Hızlı toplu giriş formunu aç'));
    fireEvent.changeText(screen.getByPlaceholderText('Örn: Parol'), 'MAJEZIK');
    fireEvent.press(screen.getByText('Listeye başka ilaç ekle'));
    fireEvent.changeText(screen.getAllByPlaceholderText('Örn: Parol')[1], 'PAROL');
    await screen.findByText(/Kanama riski/);
    fireEvent.press(screen.getByText(/Seçili ilaçları kaydet/));
    await screen.findByText('Anladım, Devam Et');

    lock();
    expect(screen.queryByText(/Kritik İlaç Etkileşimi Uyarısı/)).toBeNull();
    unlock();

    await act(async () => fireEvent.press(screen.getByText('Vazgeç')));
    expect(screen.queryByText(/Kritik İlaç Etkileşimi Uyarısı/)).toBeNull();
    expect(mockAddMedicine).not.toHaveBeenCalled();
  });
});
