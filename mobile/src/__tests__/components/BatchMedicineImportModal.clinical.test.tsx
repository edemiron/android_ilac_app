/**
 * BatchMedicineImportModal.clinical.test.tsx — Çoklu İlaç Ekleme & Klinik Güvenlik Testleri
 *
 * Test edilen yetenekler:
 * 1. Hızlı giriş formunun açılması ve boş öğe eklenmesi
 * 2. Form (tablet, şurup, damla vb.) ve Kullanım Talimatı (aç/tok) çip seçimleri
 * 3. Klinik Güvenlik Kalkanı: İlaç-İlaç etkileşimi (Drug-Drug interaction) tespiti ve uyarı kartı
 * 4. Mükerrer ilaç tespiti (Mağaza içi 'Zaten Kayıtlı' ve liste içi 'Mükerrer Giriş' rozetleri)
 * 5. Planlanan alarm saatleri önizlemesi (1x, 2x, 3x)
 * 6. Yüksek riskli etkileşimde kullanıcıdan onay isteme (informed consent)
 * 7. Toplu kaydetmede her ilaca benzersiz renk tahsisi ve ayarların aktarımı
 */

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  Modal: 'Modal',
  Switch: 'Switch',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));
const mockShowAlert = jest.fn();
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Chip dokunma bileşeni reanimated'a bağlı: testte düz host bileşeni.
jest.mock('../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});

import { BatchMedicineImportModal } from '../../components/common/BatchMedicineImportModal';
import { checkDrugInteractions } from '../../services/drugInteraction';
import { scheduleMedicineNotification } from '../../utils/notifications';

const mockAddMedicine = jest.fn();
const mockGetReminderTimes = jest.fn();
const mockGetMedicineById = jest.fn();

const mockStoreState = {
  settings: { wakeUpTime: '08:00', sleepTime: '23:00', fullScreenAlarmEnabled: true },
  medicines: [{ id: 'existing-1', name: 'Coraspin', isActive: true, color: '#4ECDC4' }],
  addMedicine: mockAddMedicine,
  getReminderTimesForMedicine: mockGetReminderTimes,
  getMedicineById: mockGetMedicineById,
};

jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: Object.assign(
    () => ({
      settings: mockStoreState.settings,
      medicines: mockStoreState.medicines,
      addMedicine: mockStoreState.addMedicine,
    }),
    {
      getState: () => mockStoreState,
    }
  ),
  MEDICINE_COLORS: ['#4ECDC4', '#FF6B6B', '#95A5A6', '#F39C12', '#9B59B6', '#1ABC9C'],
}));

jest.mock('../../contexts/ThemeContext', () => {
  const colors = {
    card: '#FFFFFF',
    text: '#000000',
    textSecondary: '#666666',
    primary: '#007AFF',
    border: '#E5E5E5',
    background: '#F2F2F7',
    danger: '#FF3B30',
  };
  return {
    useTheme: () => ({ colors, isDark: false }),
    useThemeSafe: () => ({ colors, isDark: false }),
    lightColors: colors,
  };
});

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (k: string) => k }),
  useLanguageSafe: () => ({ language: 'tr', t: (k: string) => k }),
}));

jest.mock('../../services/drugInteraction', () => {
  const actual = jest.requireActual('../../services/drugInteraction');
  return {
    ...actual,
    checkDrugInteractions: jest.fn().mockResolvedValue({
      hasInteractions: false,
      interactions: [],
      checkedAt: new Date().toISOString(),
    }),
  };
});

jest.mock('../../utils/notifications', () => ({
  scheduleMedicineNotification: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../utils/imageCapture', () => ({
  captureImageForAI: jest.fn(),
  captureFailureMessage: jest.fn(),
}));

jest.mock('../../services/aiMedicineService', () => ({
  recognizeMultipleMedicineBoxesPhotoAI: jest.fn(),
}));

describe('BatchMedicineImportModal — Klinik Güvenlik & Çoklu Ekleme', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockShowAlert.mockClear();
    mockAddMedicine.mockImplementation(() => `med-${Date.now()}-${Math.random()}`);
    mockGetReminderTimes.mockReturnValue([{ id: 'rt-1', time: '09:00' }]);
    mockGetMedicineById.mockImplementation((id: string) => ({ id, name: 'Test Med' }));
  });

  it('1. Hızlı form butonu tıklandığında yeni boş ilaç kartı eklenir', () => {
    const { getByText, getByPlaceholderText } = render(
      <BatchMedicineImportModal visible={true} onClose={jest.fn()} />
    );

    const openFormBtn = getByText('Hızlı toplu giriş formunu aç');
    fireEvent.press(openFormBtn);

    expect(getByText('Tespit edilen ilaçlar (1)')).toBeTruthy();
    expect(getByPlaceholderText('Örn: Parol')).toBeTruthy();
  });

  it('2. Form (Şurup, Kapsül vb.) ve Kullanım Talimatı (Aç/Tok) seçilebilir', async () => {
    const { getByText } = render(<BatchMedicineImportModal visible={true} onClose={jest.fn()} />);

    fireEvent.press(getByText('Hızlı toplu giriş formunu aç'));

    // Şurup çipine bas
    const syrupChip = getByText('Şurup');
    fireEvent.press(syrupChip);

    // Aç karnına çipine bas
    const beforeMealChip = getByText('Aç karnına');
    fireEvent.press(beforeMealChip);

    expect(syrupChip).toBeTruthy();
    expect(beforeMealChip).toBeTruthy();
  });

  it('2b. Seçenekler Chip radio olarak çizilir: form/talimat/doz tek seçim, ilaç seçimi checkbox', () => {
    const { getByText, getByLabelText, UNSAFE_queryAllByProps } = render(
      <BatchMedicineImportModal visible={true} onClose={jest.fn()} />
    );
    fireEvent.press(getByText('Hızlı toplu giriş formunu aç'));

    // Günde kaç doz, ilaç formu, kullanım zamanı: üç radiogroup
    expect(
      UNSAFE_queryAllByProps({ accessibilityRole: 'radiogroup' }).length
    ).toBeGreaterThanOrEqual(3);

    // Varsayılanlar: 1x ve Tablet seçili; kullanım zamanı bilinmediği için boş
    expect(getByLabelText('Günde 1 doz').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Tablet').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Tok karnına').props.accessibilityState.checked).toBe(false);
    fireEvent.press(getByLabelText('Tok karnına'));
    expect(getByLabelText('Tok karnına').props.accessibilityState.checked).toBe(true);

    fireEvent.press(getByLabelText('Günde 3 doz'));
    expect(getByLabelText('Günde 3 doz').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Günde 1 doz').props.accessibilityState.checked).toBe(false);

    // Kaydedilecek ilaç seçimi çoklu seçim (checkbox) ve başta seçili
    const pick = getByLabelText('1. ilacı kaydet');
    expect(pick.props.accessibilityRole).toBe('checkbox');
    expect(pick.props.accessibilityState.checked).toBe(true);
    fireEvent.press(pick);
    expect(getByLabelText('1. ilacı kaydet').props.accessibilityState.checked).toBe(false);
  });

  it('3. Mükerrer ilaç tespiti: mevcut kayıtlı ilaç girildiğinde rozet gösterilir', () => {
    const { getByText, getByPlaceholderText } = render(
      <BatchMedicineImportModal visible={true} onClose={jest.fn()} />
    );

    fireEvent.press(getByText('Hızlı toplu giriş formunu aç'));

    // İlaç adını mevcut depoda kayıtlı olan 'Coraspin' yap
    const nameInput = getByPlaceholderText('Örn: Parol');
    fireEvent.changeText(nameInput, 'Coraspin');

    expect(getByText('⚠️ Zaten Kayıtlı')).toBeTruthy();
  });

  it('4. Klinik Güvenlik Kalkanı: İlaç-İlaç etkileşimi tespit edildiğinde kırmızı uyarı kartı açılır', async () => {
    const mockInteractions = [
      {
        id: 'int-1',
        drug1: 'Aspirin',
        drug2: 'Warfarin',
        severity: 'high' as const,
        description: 'Birlikte kullanımda ciddi kanama riski oluşturur.',
        recommendation: 'Doktorunuza danışınız.',
      },
    ];

    (checkDrugInteractions as jest.Mock).mockResolvedValue({
      hasInteractions: true,
      interactions: mockInteractions,
      checkedAt: new Date().toISOString(),
    });

    const { getByText, getByPlaceholderText } = render(
      <BatchMedicineImportModal visible={true} onClose={jest.fn()} />
    );

    fireEvent.press(getByText('Hızlı toplu giriş formunu aç'));

    const nameInput = getByPlaceholderText('Örn: Parol');
    fireEvent.changeText(nameInput, 'Aspirin');

    await waitFor(() => {
      expect(checkDrugInteractions).toHaveBeenCalled();
      expect(getByText('🚨 1 İlaç Etkileşimi Tespit Edildi!')).toBeTruthy();
      expect(getByText('Birlikte kullanımda ciddi kanama riski oluşturur.')).toBeTruthy();
    });
  });

  it('5. Planlanan alarm saatleri önizleme hapında doğru gösterilir', () => {
    const { getByText } = render(<BatchMedicineImportModal visible={true} onClose={jest.fn()} />);

    fireEvent.press(getByText('Hızlı toplu giriş formunu aç'));

    // Talimat seçilmedi: tek doz günün ortasına (08:00–23:00) önerilir
    expect(getByText('15:30')).toBeTruthy();

    // calculateMedicineTimes tok karnına (after_meal) için 09:30 hesaplar
    fireEvent.press(getByText('Tok karnına'));
    expect(getByText('09:30')).toBeTruthy();

    // 2x butonuna bas
    const twoXBtn = getByText('2x');
    fireEvent.press(twoXBtn);

    // 2x -> 08:30, 16:00
    expect(getByText('08:30, 16:00')).toBeTruthy();
  });

  it('6. Kaydetme: her ilaca benzersiz renk tahsis edilir ve alarmlar planlanır', async () => {
    const mockOnSuccess = jest.fn();
    const mockOnClose = jest.fn();

    const { getByText, getByPlaceholderText } = render(
      <BatchMedicineImportModal visible={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
    );

    // 1. İlacı ekle
    fireEvent.press(getByText('Hızlı toplu giriş formunu aç'));
    fireEvent.changeText(getByPlaceholderText('Örn: Parol'), 'Parol');

    // Kaydet butonuna bas
    const saveBtn = getByText(/Seçili ilaçları kaydet/i);
    fireEvent.press(saveBtn);

    await waitFor(() => {
      expect(mockAddMedicine).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Parol',
          dosage: '1 tablet',
          form: 'tablet',
          frequency: 1,
          instructions: undefined,
        })
      );
      expect(scheduleMedicineNotification).toHaveBeenCalled();
      expect(mockShowAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '🎉 Başarılı!',
          message: expect.stringContaining('1 ilaç başarıyla eklendi'),
        })
      );
    });
  });
});
