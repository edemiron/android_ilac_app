/**
 * BatchMedicineImportModal — kullanıcının seçmediği talimat kaydedilmez, inceleme
 * adımında "Belirtilmemiş" görünür.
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
  Alert: { alert: jest.fn() },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
// Chip dokunma bileşeni reanimated'a bağlı: testte düz host bileşeni.
jest.mock('../../components/common/MotiPressable', () => ({ MotiPressable: 'MotiPressable' }));

const mockAddMedicine = jest.fn((_medicine: Record<string, unknown>) => 'med-1');
const mockStoreState = {
  settings: { wakeUpTime: '08:00', sleepTime: '23:00' },
  medicines: [],
  addMedicine: mockAddMedicine,
};
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: Object.assign(() => mockStoreState, { getState: () => mockStoreState }),
}));
jest.mock('../../contexts/ThemeContext', () => {
  const colors = {
    card: '#FFFFFF',
    text: '#000000',
    textSecondary: '#666666',
    primary: '#007AFF',
    border: '#E5E5E5',
    background: '#F2F2F7',
    error: '#FF3B30',
  };
  const theme = () => ({ colors, isDark: false });
  return { useTheme: theme, useThemeSafe: theme, lightColors: colors };
});
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (k: string) => k }),
  useLanguageSafe: () => ({ language: 'tr' }),
}));
jest.mock('../../utils/notifications', () => ({
  scheduleMedicineNotification: jest.fn().mockResolvedValue(true),
}));
jest.mock('../../services/drugInteraction', () => ({
  checkDrugInteractions: jest.fn().mockResolvedValue({ interactions: [] }),
  getSeverityColor: () => '#000000',
  getSeverityIcon: () => 'warning',
}));
jest.mock('../../services/aiMedicineService', () => ({
  recognizeMultipleMedicineBoxesPhotoAI: jest.fn(),
}));
jest.mock('../../utils/imageCapture', () => ({
  captureImageForAI: jest.fn().mockResolvedValue({ ok: true, base64: 'b64' }),
  captureFailureMessage: jest.fn(),
}));

import { BatchMedicineImportModal } from '../../components/common/BatchMedicineImportModal';
import { recognizeMultipleMedicineBoxesPhotoAI } from '../../services/aiMedicineService';

const mockRecognize = recognizeMultipleMedicineBoxesPhotoAI as jest.Mock;

const saveAndGetInstruction = async (utils: ReturnType<typeof render>) => {
  fireEvent.press(utils.getByText(/Seçili ilaçları kaydet/));
  await waitFor(() => expect(mockAddMedicine).toHaveBeenCalledTimes(1));
  return mockAddMedicine.mock.calls[0][0].instructions;
};

const openWithPhoto = async (instructions?: string) => {
  mockRecognize.mockResolvedValue({
    success: true,
    medicines: [{ name: 'Betmiga', dosage: '50 mg', frequency: 1, instructions }],
  });
  const utils = render(<BatchMedicineImportModal visible={true} onClose={jest.fn()} />);
  fireEvent.press(utils.getByText('Galeriden fotoğraf seç'));
  await waitFor(() => expect(utils.getByDisplayValue('Betmiga')).toBeTruthy());
  return utils;
};

describe('BatchMedicineImportModal — ilaç formu', () => {
  beforeEach(() => mockAddMedicine.mockClear());

  it.each([
    ['cream', 'Krem'],
    ['inhaler', 'İnhaler'],
    ['powder', 'Saşe / Toz'],
    ['patch', 'Flaster'],
    ['suppository', 'Fitil'],
    ['other', 'Diğer'],
  ])('fotoğraftan okunan %s formu seçili görünür ve öyle kaydedilir', async (form, label) => {
    mockRecognize.mockResolvedValue({
      success: true,
      medicines: [{ name: 'Betmiga', dosage: '50 mg', frequency: 1, form }],
    });
    const utils = render(<BatchMedicineImportModal visible={true} onClose={jest.fn()} />);
    fireEvent.press(utils.getByText('Galeriden fotoğraf seç'));
    await waitFor(() => expect(utils.getByDisplayValue('Betmiga')).toBeTruthy());

    expect(utils.getByLabelText(label).props.accessibilityState.checked).toBe(true);
    fireEvent.press(utils.getByText(/Seçili ilaçları kaydet/));
    await waitFor(() => expect(mockAddMedicine).toHaveBeenCalledTimes(1));
    expect(mockAddMedicine.mock.calls[0][0].form).toBe(form);
  });
});

describe('BatchMedicineImportModal — kullanım talimatı', () => {
  beforeEach(() => mockAddMedicine.mockClear());

  it('elle eklenen satır: talimat seçilmediyse boş kaydedilir', async () => {
    const utils = render(<BatchMedicineImportModal visible={true} onClose={jest.fn()} />);
    fireEvent.press(utils.getByText('Hızlı toplu giriş formunu aç'));
    fireEvent.changeText(utils.getByPlaceholderText('Örn: Parol'), 'Betmiga');

    expect(utils.getByText('Kullanım zamanı: Belirtilmemiş')).toBeTruthy();
    for (const chip of ['Aç karnına', 'Tok karnına']) {
      expect(utils.getByLabelText(chip).props.accessibilityState.checked).toBe(false);
    }
    expect(await saveAndGetInstruction(utils)).toBeUndefined();
  });

  it('elle eklenen satır: kullanıcının seçtiği "Tok karnına" kaydedilir', async () => {
    const utils = render(<BatchMedicineImportModal visible={true} onClose={jest.fn()} />);
    fireEvent.press(utils.getByText('Hızlı toplu giriş formunu aç'));
    fireEvent.changeText(utils.getByPlaceholderText('Örn: Parol'), 'Betmiga');
    fireEvent.press(utils.getByText('Tok karnına'));

    expect(await saveAndGetInstruction(utils)).toBe('after_meal');
  });

  it('fotoğraf: talimat okunamadıysa "Belirtilmemiş" görünür ve boş kaydedilir', async () => {
    const utils = await openWithPhoto(undefined);
    expect(utils.getByText('Kullanım zamanı: Belirtilmemiş')).toBeTruthy();
    expect(await saveAndGetInstruction(utils)).toBeUndefined();
  });

  it('fotoğraf: "Tok" okunduysa öyle kaydedilir', async () => {
    const utils = await openWithPhoto('after_meal');
    expect(await saveAndGetInstruction(utils)).toBe('after_meal');
  });

  it('çipi olmayan talimat (yatmadan önce) inceleme adımında adıyla görünür', async () => {
    const utils = await openWithPhoto('before_sleep');
    expect(utils.getByText('Kullanım zamanı: Yatmadan önce')).toBeTruthy();
  });
});
