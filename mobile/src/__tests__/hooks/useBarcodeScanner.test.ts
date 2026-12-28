/**
 * useBarcodeScanner.test.ts
 *
 * Barkod tarama sonrası otomatik form, dozaj, miktar ve kullanım sıklığı
 * çıkarımı entegrasyon testleri.
 */

import { renderHook, act } from '@testing-library/react-native';
import { useBarcodeScanner } from '../../hooks/useBarcodeScanner';
import * as orchestrator from '../../services/medicineSearchOrchestrator';

// Mock navigation
const mockNavigate = jest.fn();
const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
  }),
}));

// Mock SubscriptionContext
const mockIncrementScan = jest.fn();
jest.mock('../../contexts/SubscriptionContext', () => ({
  useSubscription: () => ({
    incrementBarcodeScanCount: mockIncrementScan,
    isPremium: true,
  }),
}));

// Mock MedicineStore
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: () => ({
    medicines: [],
  }),
}));

// Mock AlertContext
const mockShowAlert = jest.fn();
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showAlert: mockShowAlert,
  }),
}));

// Mock searchByBarcode
jest.mock('../../services/medicineSearchOrchestrator', () => ({
  searchByBarcode: jest.fn(),
}));

describe('useBarcodeScanner - Smart Deduction Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('navigates to AddMedicine with deduced form, dosage, frequency, and instruction', async () => {
    (orchestrator.searchByBarcode as jest.Mock).mockResolvedValueOnce({
      success: true,
      medicine: {
        name: 'AUGMENTIN-BID 1000 MG 14 FILM TABLET',
        dosage: '1000 MG',
        form: 'FILM TABLET' as any,
        atcCode: 'J01CR02',
        genericName: 'Amoksisilin ve enzim inhibitoru',
      },
      source: 'titck_cache',
      confidence: 95,
    });

    const { result } = renderHook(() => useBarcodeScanner());

    // Scan barcode
    await act(async () => {
      await result.current.handleBarCodeScanned({ data: '8699525095404' });
    });

    expect(result.current.searchStatus).toBe('found');
    expect(result.current.foundMedicine?.name).toBe('AUGMENTIN-BID 1000 MG 14 FILM TABLET');

    // Confirm addition
    await act(async () => {
      await result.current.handleConfirmMedicine();
    });

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({
      name: 'AddMedicine',
      params: {
        barcode: '8699525095404',
        prefillName: 'AUGMENTIN-BID 1000 MG 14 FILM TABLET',
        prefillDosage: '1000 MG',
        prefillDosageAmount: '1',
        prefillForm: 'tablet',
        prefillFrequency: 2,
        prefillInstruction: 'after_meal',
        prefillManufacturer: undefined,
        prefillGenericName: 'Amoksisilin ve enzim inhibitoru',
        prefillBadgeText: expect.stringContaining('Tablet • 1000 MG • Günde 2x'),
      },
      merge: true,
    });
  });

  it('hiçbir klinik kurala uymayan ilaçta "tok" uydurmaz, formun nötr değerini geçer', async () => {
    (orchestrator.searchByBarcode as jest.Mock).mockResolvedValueOnce({
      success: true,
      medicine: { name: 'BETMIGA 50 MG TABLET', dosage: '50 MG', form: 'tablet' },
      source: 'titck_cache',
      confidence: 95,
    });
    const { result } = renderHook(() => useBarcodeScanner());
    await act(async () => {
      await result.current.handleBarCodeScanned({ data: '8699525095404' });
    });
    await act(async () => {
      await result.current.handleConfirmMedicine();
    });

    const { params } = mockNavigate.mock.calls[0][0];
    // undefined olamaz: `merge: true` bir önceki taramanın talimatını geri getirirdi.
    expect(params.prefillInstruction).toBe('any_time');
    expect(params.prefillBadgeText).not.toMatch(/Tok|Fark Etmez/);
  });

  it('deduces PPI morning fasting schedule on barcode edit', async () => {
    (orchestrator.searchByBarcode as jest.Mock).mockResolvedValueOnce({
      success: true,
      medicine: {
        name: 'NEXIUM 40 MG ENTERIK KAPLI KAPSUL',
        dosage: '40 MG',
        form: 'KAPSÜL' as any,
        atcCode: 'A02BC05',
      },
      source: 'titck_cache',
      confidence: 95,
    });

    const { result } = renderHook(() => useBarcodeScanner());

    await act(async () => {
      await result.current.handleBarCodeScanned({ data: '8699786150019' });
    });

    act(() => {
      result.current.handleEditMedicine();
    });

    expect(mockNavigate).toHaveBeenCalledWith({
      name: 'AddMedicine',
      params: {
        barcode: '8699786150019',
        prefillName: 'NEXIUM 40 MG ENTERIK KAPLI KAPSUL',
        prefillDosage: '40 MG',
        prefillDosageAmount: '1',
        prefillForm: 'capsule',
        prefillFrequency: 1,
        prefillInstruction: 'before_meal',
        prefillBadgeText: expect.stringContaining('Kapsül • 40 MG • Günde 1x (Aç Karnına)'),
      },
      merge: true,
    });
  });

  it.each(['handleConfirmMedicine', 'handleEditMedicine'] as const)(
    'katalogdaki doz ve formu addan yeniden tahmin etmez: %s',
    async handler => {
      (orchestrator.searchByBarcode as jest.Mock).mockResolvedValueOnce({
        success: true,
        medicine: {
          name: 'BATTICON %10 TOPIKAL COZELTI (100 ML)',
          dosage: '%10',
          form: 'cream',
          fromCatalogue: true,
        },
        source: 'titck_cache',
        confidence: 95,
      });
      const { result } = renderHook(() => useBarcodeScanner());
      await act(async () => {
        await result.current.handleBarCodeScanned({ data: '8699525095404' });
      });
      await act(async () => {
        await result.current[handler]();
      });

      expect(mockNavigate.mock.calls[0][0].params).toMatchObject({
        prefillForm: 'cream',
        prefillDosage: '%10',
      });
    }
  );
});
