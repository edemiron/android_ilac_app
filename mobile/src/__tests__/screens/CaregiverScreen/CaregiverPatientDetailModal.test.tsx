/**
 * Bakıcının hasta ayrıntı ekranı: program ya da doz kayıtları OKUNAMADIĞINDA
 * "her şey yolunda" izlenimi vermemeli (yüzde, yeşil onay, "ilaç yok" metni).
 */
import { fireEvent, render } from '@testing-library/react-native';
import { CaregiverPatientDetailModal } from '../../../screens/CaregiverScreen/components/CaregiverPatientDetailModal';
import { getPatientFullSchedule } from '../../../services/caregiverService';
import type { PatientInfo } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';

jest.mock('react-native', () => ({
  StyleSheet: { create: <T,>(styles: T): T => styles, flatten: <T,>(styles: T): T => styles },
  Platform: { OS: 'android' },
  Dimensions: { get: () => ({ width: 390, height: 844 }) },
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  Pressable: 'Pressable',
  TextInput: 'TextInput',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  Linking: { openURL: jest.fn() },
}));
jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: mockColors, isDark: false }),
}));
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../../hooks/useHaptics', () => ({ useHaptics: () => ({ trigger: jest.fn() }) }));
jest.mock('../../../services/caregiverService', () => ({
  getPatientFullSchedule: jest.fn(),
  getPatientPhoneNumber: jest.fn().mockResolvedValue(''),
  subscribeToPatientLiveLogs: jest.fn(() => () => {}),
}));

const mockColors = {
  primary: '#0D9488',
  text: '#0F172A',
  textSecondary: '#475569',
  card: '#FFFFFF',
  border: '#E2E8F0',
} as unknown as ThemeColors;

const emptySchedule = {
  medicines: [],
  todayReminderTimes: [],
  logs: [],
  todayCompletedCount: 0,
  todayTotalCount: 0,
  patientTimeZone: null,
  todayKey: '2026-12-23',
};

const renderWith = (schedule: object) => {
  (getPatientFullSchedule as jest.Mock).mockResolvedValue({ ...emptySchedule, ...schedule });
  return render(
    <CaregiverPatientDetailModal
      visible
      patient={{ id: 'p1', name: 'Enes' } as PatientInfo}
      onClose={jest.fn()}
      colors={mockColors}
      language="tr"
    />
  );
};

describe('CaregiverPatientDetailModal', () => {
  it('program okunamadıysa yüzde ve "ilaç yok" yerine görüntülenemediğini söyler', async () => {
    const { findByText, findAllByText, queryByText, getByText } = renderWith({
      scheduleReadable: false,
      historyReadable: false,
      todayPercent: null,
    });

    expect(await findByText(/Hasta izni kapatmış ya da internet bağlantınız/)).toBeTruthy();
    expect(queryByText(/%/)).toBeNull();
    expect(queryByText(/doz tamamlandı/)).toBeNull();
    expect(queryByText('Bugün için planlanmış ilaç yok')).toBeNull();
    expect((await findAllByText('İlaç programı görüntülenemiyor')).length).toBeGreaterThan(0);

    fireEvent.press(getByText('Tüm ilaçlar'));
    expect(queryByText('Kayıtlı ilaç bulunamadı')).toBeNull();
    fireEvent.press(getByText('İlaç geçmişi'));
    expect(queryByText('Henüz ilaç kaydı bulunmuyor')).toBeNull();
  });

  it('yalnız doz kayıtları okunamadıysa dozların durumunun bilinmediğini söyler', async () => {
    const { findByText, queryByText, getByText } = renderWith({
      scheduleReadable: true,
      historyReadable: false,
      todayPercent: null,
      medicines: [{ id: 'med-1', name: 'Aspirin' }],
      todayReminderTimes: [{ id: 'rt-1', medicineId: 'med-1', time: '08:00' }],
      todayTotalCount: 1,
    });

    expect(await findByText(/dozların alınıp alınmadığı bilinmiyor/)).toBeTruthy();
    expect(queryByText(/%/)).toBeNull();
    expect(getByText(/Aspirin/)).toBeTruthy();
    expect(getByText('Bilinmiyor')).toBeTruthy();
    expect(queryByText('Bekliyor')).toBeNull();
  });

  it('okunabilen programda yüzde ve sayım gösterilir', async () => {
    const { findByText, getByText } = renderWith({
      scheduleReadable: true,
      historyReadable: true,
      todayPercent: 50,
      todayCompletedCount: 1,
      todayTotalCount: 2,
    });

    expect(await findByText('%50')).toBeTruthy();
    expect(getByText(/doz tamamlandı/)).toBeTruthy();
    expect(getByText('Bugün için planlanmış ilaç yok')).toBeTruthy();
  });
});
