/**
 * useAddMedicine.smartDeduction.test.tsx
 *
 * Akıllı barkod / TİTCK form, dozaj, miktar, sıklık ve talimat
 * prefill ve autocomplete çıkarım test paketi.
 */

import React from 'react';
import { render, act } from '@testing-library/react-native';
import { useAddMedicine } from '../../hooks/useAddMedicine';

const mockParams: Record<string, any> = {};

jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({
    params: mockParams,
  }),
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
  }),
}));

jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: () => ({
    getMedicineById: jest.fn(),
    settings: {
      wakeUpTime: '08:00',
      sleepTime: '23:00',
    },
    getNextAvailableColor: () => '#4F46E5',
    medicines: [],
  }),
}));

jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#4F46E5',
      background: '#FFFFFF',
      text: '#000000',
      card: '#F3F4F6',
      border: '#E5E7EB',
      placeholder: '#9CA3AF',
    },
    isDark: false,
  }),
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'tr',
  }),
}));

jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showAlert: jest.fn(),
  }),
}));

jest.mock('../../hooks/useMedicinePersistence', () => ({
  useMedicinePersistence: () => ({
    handleSave: jest.fn().mockResolvedValue(true),
    handleScanBarcode: jest.fn(),
    handleCancel: jest.fn(),
  }),
}));

describe('useAddMedicine - Smart Deduction Prefill', () => {
  let captureRef: { current: ReturnType<typeof useAddMedicine> | null } = { current: null };

  function TestHookConsumer() {
    captureRef.current = useAddMedicine();
    return null;
  }

  beforeEach(() => {
    Object.keys(mockParams).forEach(k => delete mockParams[k]);
    captureRef.current = null;
  });

  it('initializes formState directly from smart deduction route params', () => {
    Object.assign(mockParams, {
      barcode: '8699525095404',
      prefillName: 'AUGMENTIN-BID 1000 MG 14 FILM TABLET',
      prefillDosage: '1000 MG',
      prefillDosageAmount: '1',
      prefillForm: 'tablet',
      prefillFrequency: 2,
      prefillInstruction: 'after_meal',
      prefillBadgeText:
        '✨ Barkoddan otomatik tanımlandı: Tablet • 1000 MG • Günde 2x (Tok Karnına)',
    });

    render(<TestHookConsumer />);

    expect(captureRef.current?.formState.name).toBe('AUGMENTIN-BID 1000 MG 14 FILM TABLET');
    expect(captureRef.current?.formState.medicineForm).toBe('tablet');
    expect(captureRef.current?.formState.dosage).toBe('1000 MG');
    expect(captureRef.current?.formState.dosageAmount).toBe('1');
    expect(captureRef.current?.formState.frequency).toBe(2);
    expect(captureRef.current?.formState.instruction).toBe('after_meal');
    expect(captureRef.current?.formState.customTimes).toEqual(['08:00', '21:00']);
    expect(captureRef.current?.prefillBadgeText).toContain('Tablet • 1000 MG • Günde 2x');
  });

  it('allows dismissing the smart deduction badge', () => {
    Object.assign(mockParams, {
      prefillBadgeText: '✨ Otomatik tanımlandı',
    });

    render(<TestHookConsumer />);

    expect(captureRef.current?.prefillBadgeText).toBe('✨ Otomatik tanımlandı');

    act(() => {
      captureRef.current?.handleDismissBadge();
    });

    expect(captureRef.current?.prefillBadgeText).toBeUndefined();
  });

  it('applies smart deduction on autocomplete item selection', () => {
    render(<TestHookConsumer />);

    act(() => {
      captureRef.current?.handleSelectAutocomplete({
        id: 'titck_123',
        name: 'NEXIUM 40 MG ENTERIK KAPLI KAPSUL',
        dosage: '40 MG',
        form: 'capsule',
        genericName: 'Esomeprazol',
        atcCode: 'A02BC05',
        manufacturer: 'AstraZeneca',
        matchScore: 99,
      });
    });

    expect(captureRef.current?.formState.name).toBe('NEXIUM 40 MG ENTERIK KAPLI KAPSUL');
    expect(captureRef.current?.formState.medicineForm).toBe('capsule');
    expect(captureRef.current?.formState.dosage).toBe('40 MG');
    expect(captureRef.current?.formState.dosageAmount).toBe('1');
    expect(captureRef.current?.formState.frequency).toBe(1);
    expect(captureRef.current?.formState.instruction).toBe('before_meal');
    expect(captureRef.current?.prefillBadgeText).toContain(
      'Kapsül • 40 MG • Günde 1x (Aç Karnına)'
    );
  });

  it('overrides misclassified raw TİTCK form with clinical deduction on autocomplete (e.g. Novaqua)', () => {
    render(<TestHookConsumer />);

    act(() => {
      captureRef.current?.handleSelectAutocomplete({
        id: 'titck_novaqua',
        name: 'NOVAQUA TEK DOZLUK GOZ DAMLASI 30 FLAKON',
        dosage: '',
        form: 'injection', // Raw TİTCK database has 'injection' due to 'flakon'
        genericName: 'artificial tears and other indifferent preparations',
        atcCode: 'S01XA20',
        manufacturer: 'DEVA HOLDİNG A.Ş.',
        matchScore: 95,
      });
    });

    expect(captureRef.current?.formState.name).toBe('NOVAQUA TEK DOZLUK GOZ DAMLASI 30 FLAKON');
    expect(captureRef.current?.formState.medicineForm).toBe('drops'); // Clinical deduction overrides 'injection' to 'drops'
    expect(captureRef.current?.formState.dosageAmount).toBe('1');
    expect(captureRef.current?.formState.frequency).toBe(2);
    expect(captureRef.current?.formState.instruction).toBe('any_time');
    expect(captureRef.current?.prefillBadgeText).toContain(
      'Damla • 1 flakon • Günde 2x (Fark Etmez)'
    );
  });

  it('keeps the form and dosage of an embedded catalogue record as they are', () => {
    render(<TestHookConsumer />);

    act(() => {
      captureRef.current?.handleSelectAutocomplete({
        id: '8699525095404',
        name: 'BATTICON %10 TOPIKAL COZELTI (100 ML)',
        dosage: '%10',
        form: 'cream',
        manufacturer: 'ADEKA',
        matchScore: 95,
        fromCatalogue: true,
      });
    });

    expect(captureRef.current?.formState.medicineForm).toBe('cream');
    expect(captureRef.current?.formState.dosage).toBe('%10');
  });
});
