/* global setImmediate */
/**
 * Yapay zekâ sekmesi ve prospektüs ekranı: rıza yoksa sorgu başlamaz.
 */
import { act, renderHook } from '@testing-library/react-native';

const mockAnalyze = jest.fn();
const mockInfo = jest.fn();
jest.mock('../../services/aiMedicineService', () => ({
  analyzeClinicalAndFoodInteractionsWithAI: (...args: unknown[]) => mockAnalyze(...args),
  getMedicineInfoAI: (...args: unknown[]) => mockInfo(...args),
}));
jest.mock('../../services/globalMedicineService', () => ({
  getMedicineById: jest.fn().mockResolvedValue(null),
}));
jest.mock('../../services/drugInteraction', () => ({
  checkMultipleInteractions: jest.fn().mockResolvedValue({ interactions: [] }),
}));
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({ params: { medicineName: 'Parol', dosage: '500 mg' } }),
}));
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));
const mockLanguage = { t: (key: string) => key, language: 'tr' };
jest.mock('../../contexts/LanguageContext', () => ({ useLanguage: () => mockLanguage }));
const mockMedicines = [{ id: 'm1', name: 'Parol', isActive: true }];
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: () => ({ medicines: mockMedicines }),
}));

import { useInteractionsController } from '../../screens/InteractionsScreen/hooks/useInteractionsController';
import { useMedicineProspectusController } from '../../screens/MedicineProspectusScreen/hooks/useMedicineProspectusController';
import { useConsentPromptStore } from '../../services/consentPrompt';
import { __reloadConsentsForTests, setActiveConsentUser } from '../../stores/consentStore';
import { answerPromptWith, grantConsent, revokeConsent } from '../helpers/consent';

const settle = () => act(() => new Promise<void>(resolve => setImmediate(() => resolve())));

beforeEach(() => {
  jest.clearAllMocks();
  mockAnalyze.mockResolvedValue({ success: true });
  mockInfo.mockResolvedValue({ success: true, medicine: { prospectus: { usage: 'x' } } });
  __reloadConsentsForTests();
  setActiveConsentUser('test-user');
});

describe('etkileşim ekranı — yapay zekâ sekmesi', () => {
  it('ilk açılışta sorar; reddedilince liste gönderilmez', async () => {
    const { result } = renderHook(() => useInteractionsController());
    await settle();
    act(() => result.current.setActiveTab('ai'));
    await act(() => answerPromptWith(false));
    expect(mockAnalyze).not.toHaveBeenCalled();
    expect(result.current.activeTab).toBe('ai');
    expect(result.current.isAILoading).toBe(false);
  });

  it('kabul edilince analiz başlar', async () => {
    const { result } = renderHook(() => useInteractionsController());
    await settle();
    act(() => result.current.setActiveTab('ai'));
    await act(() => answerPromptWith(true));
    expect(mockAnalyze).toHaveBeenCalledTimes(1);
  });

  it('daha önce reddedene sekmeye girince yeniden sorulmaz, düğmeye basınca sorulur', async () => {
    revokeConsent('ai');
    const { result } = renderHook(() => useInteractionsController());
    await settle();
    act(() => result.current.setActiveTab('ai'));
    await settle();
    expect(useConsentPromptStore.getState().kind).toBeNull();

    act(() => void result.current.runAIAnalysis());
    await act(() => answerPromptWith(false));
    expect(mockAnalyze).not.toHaveBeenCalled();
  });
});

describe('prospektüs ekranı', () => {
  it('açılışta sorar; reddedilince sorgu yapılmaz ve nedeni yazılır', async () => {
    const { result } = renderHook(() => useMedicineProspectusController());
    await act(() => answerPromptWith(false));
    expect(mockInfo).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toContain('izniniz olmadan sorgulanmaz');
  });

  it('rıza varken sormadan sorgular', async () => {
    grantConsent('ai');
    const { result } = renderHook(() => useMedicineProspectusController());
    await settle();
    expect(mockInfo).toHaveBeenCalledWith('Parol', '500 mg');
    expect(result.current.error).toBeNull();
  });
});
